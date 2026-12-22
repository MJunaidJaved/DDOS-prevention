# DDoS Detection API: serves Model A and Model B predictions to the frontend.

import os
import joblib
import pandas as pd
import math

from io import BytesIO
from datetime import datetime
from threading import Lock
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal


# ==========================================
# PROJECT PATHS
# ==========================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.abspath(
    os.path.join(BASE_DIR, "..", "models")
)


# ==========================================
# MODEL FEATURES
# ==========================================

MODEL_FEATURES = {
    "model_a": [
        "Dst Port", "Protocol", "Flow Byts/s", "Flow Pkts/s",
        "Flow IAT Max", "Flow IAT Min", "Bwd IAT Max",
        "Bwd IAT Min", "Fwd PSH Flags", "Fwd Header Len",
        "Bwd Header Len", "Bwd Pkts/s", "Pkt Len Max",
        "Pkt Len Var", "RST Flag Cnt", "PSH Flag Cnt",
        "ACK Flag Cnt", "URG Flag Cnt", "CWE Flag Count",
        "Down/Up Ratio", "Init Fwd Win Byts",
        "Init Bwd Win Byts", "Fwd Seg Size Min",
        "Active Max", "Idle Std", "Win_Byts_Ratio",
        "Payload_Density"
    ],

    "model_b": [
        "ACK Flag Cnt", "PSH Flag Cnt", "CWE Flag Count",
        "RST Flag Cnt", "Fwd PSH Flags", "URG Flag Cnt",
        "Down/Up Ratio", "Fwd Header Len", "Pkt Len Max",
        "Bwd Header Len", "Pkt Len Var", "Flow IAT Min",
        "Flow IAT Max", "Flow Pkts/s", "Bwd Pkts/s",
        "Flow Byts/s", "Bwd IAT Max", "Bwd IAT Min",
        "Active Max", "Idle Std", "Payload_Density"
    ]
}


MODEL_DETAILS = {
    "model_a": {
        "name": "Model A",
        "algorithm": "Random Forest"
    },
    "model_b": {
        "name": "Model B",
        "algorithm": "LightGBM"
    }
}


# ==========================================
# LOAD TRAINED MODELS
# ==========================================

try:
    model_a = joblib.load(
        os.path.join(MODEL_DIR, "model_a_all_features.pkl")
    )

    model_b = joblib.load(
        os.path.join(MODEL_DIR, "model_b_clean_features.pkl")
    )

except Exception as error:
    raise RuntimeError(
        f"Could not load trained models: {error}"
    )


MODELS = {
    "model_a": model_a,
    "model_b": model_b
}


# ==========================================
# APPLICATION
# ==========================================

app = FastAPI(
    title="DDoS Detection API",
    description="Machine Learning Based DDoS Detection System",
    version="2.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# STATISTICS STORAGE
# ==========================================

stats_lock = Lock()

prediction_stats = {
    "total_flows": 0,
    "benign_count": 0,
    "ddos_count": 0,
    "confidence_sum": 0.0,
    "history": []
}


def record_prediction(prediction, confidence, model_name, features=None):

    prediction = str(prediction).lower()
    confidence = float(confidence)
    features = features or {}

    with stats_lock:

        prediction_stats["total_flows"] += 1

        if prediction == "benign":
            prediction_stats["benign_count"] += 1

        elif prediction == "ddos":
            prediction_stats["ddos_count"] += 1

        prediction_stats["confidence_sum"] += confidence

        prediction_stats["history"].insert(0, {
            "id": prediction_stats["total_flows"],
            "time": datetime.now().strftime("%H:%M:%S"),
            "prediction": prediction,
            "result": "DDoS" if prediction == "ddos" else "Benign",
            "confidence": confidence,
            "model": model_name,
            "port": features.get("Dst Port", 0),
            "packets": features.get("Flow Pkts/s", 0)
        })

        prediction_stats["history"] = (
            prediction_stats["history"][:50]
        )


# ==========================================
# REQUEST MODEL
# ==========================================

class PredictionRequest(BaseModel):
    features: dict[str, float]
    model: Literal["model_a", "model_b"] = "model_b"


# ==========================================
# SINGLE PREDICTION FUNCTION
# ==========================================

def predict_one(features, model_name):

    if model_name not in MODELS:
        raise ValueError("Invalid model selection.")

    required = MODEL_FEATURES[model_name]

    missing = [
        name for name in required
        if name not in features
    ]

    if missing:
        raise ValueError(
            "Missing features: " + ", ".join(missing)
        )

    row = {}

    for name in required:

        value = float(features[name])

        if not math.isfinite(value):
            raise ValueError(
                f"Invalid numeric value for {name}."
            )

        row[name] = value

    dataframe = pd.DataFrame(
        [row],
        columns=required
    )

    model = MODELS[model_name]

    prediction = str(
        model.predict(dataframe)[0]
    )

    probabilities = model.predict_proba(dataframe)[0]

    classes = list(model.classes_)

    confidence = float(
        probabilities[classes.index(prediction)]
    )

    return {
        "prediction": prediction,
        "confidence": confidence,
        "model": model_name
    }


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():

    return {
        "message": "DDoS Detection API is running",
        "version": "2.0.0"
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/api/health")
def health():

    return {
        "status": "healthy",
        "models_loaded": list(MODELS.keys())
    }


# ==========================================
# SINGLE PREDICTION
# ==========================================

@app.post("/api/predict")
def predict(request: PredictionRequest):

    try:

        result = predict_one(
            request.features,
            request.model
        )

        record_prediction(
            result["prediction"],
            result["confidence"],
            request.model,
            request.features
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==========================================
# BATCH PREDICTION
# ==========================================

@app.post("/api/predict-batch")
async def predict_batch(
    file: UploadFile = File(...),
    model: Literal["model_a", "model_b"] = "model_b"
):

    if not file.filename or not file.filename.lower().endswith(".csv"):

        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    try:

        content = await file.read()

        if len(content) > 20 * 1024 * 1024:

            raise HTTPException(
                status_code=413,
                detail="File exceeds 20 MB."
            )

        dataframe = pd.read_csv(
            BytesIO(content)
        )

        if dataframe.empty:
            raise ValueError("CSV file is empty.")

        if len(dataframe) > 10000:
            raise ValueError(
                "Maximum 10,000 rows per request."
            )

        required = MODEL_FEATURES[model]

        missing = [
            name for name in required
            if name not in dataframe.columns
        ]

        if missing:
            raise ValueError(
                "Missing CSV columns: " + ", ".join(missing)
            )

        input_data = dataframe[required].apply(
            pd.to_numeric,
            errors="coerce"
        )

        if input_data.isna().any().any():
            raise ValueError(
                "CSV contains missing or non-numeric values."
            )

        if not all(
            math.isfinite(float(value))
            for value in input_data.to_numpy().flatten()
        ):
            raise ValueError(
                "CSV contains infinite values."
            )

        predictions = MODELS[model].predict(input_data)

        probabilities = MODELS[model].predict_proba(input_data)

        classes = list(MODELS[model].classes_)

        results = []

        for index, prediction in enumerate(predictions):

            prediction = str(prediction)

            confidence = float(
                probabilities[index][
                    classes.index(prediction)
                ]
            )

            item = {
                "row": index + 1,
                "prediction": prediction,
                "confidence": confidence
            }

            results.append(item)

            record_prediction(
                prediction,
                confidence,
                model,
                dataframe.iloc[index].to_dict()
            )

        ddos_count = sum(
            item["prediction"].lower() == "ddos"
            for item in results
        )

        return {
            "model": model,
            "total_flows": len(results),
            "benign_count": len(results) - ddos_count,
            "ddos_count": ddos_count,
            "results": results
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    finally:
        await file.close()


# ==========================================
# MODEL INFORMATION
# ==========================================

@app.get("/api/model-info")
def model_info():

    models = {}

    for model_name, model in MODELS.items():

        models[model_name] = {
            "name": MODEL_DETAILS[model_name]["name"],
            "algorithm": MODEL_DETAILS[model_name]["algorithm"],
            "features": len(MODEL_FEATURES[model_name]),
            "feature_names": MODEL_FEATURES[model_name],
            "classes": [
                str(value) for value in model.classes_
            ]
        }

    return {
        "active_model": "model_b",
        "models": models
    }


# ==========================================
# DASHBOARD STATISTICS
# ==========================================

@app.get("/api/stats")
def get_stats():

    with stats_lock:

        total = prediction_stats["total_flows"]

        average_confidence = (
            prediction_stats["confidence_sum"] / total
            if total > 0 else 0
        )

        return {
            "total_flows": total,
            "benign_count": prediction_stats["benign_count"],
            "ddos_count": prediction_stats["ddos_count"],
            "average_confidence": average_confidence,
            "history": list(prediction_stats["history"])
        }
