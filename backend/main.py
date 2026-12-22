# DDoS Detection API: serves Model A and Model B predictions to the frontend.

import os
import joblib
import pandas as pd
import math
import time
import sqlite3

from io import BytesIO
from datetime import datetime
from threading import Lock
from fastapi import FastAPI, HTTPException, UploadFile, File, Query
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
# PREDICTION HISTORY (SQLite, survives restarts)
# ==========================================

DB_PATH = os.path.join(BASE_DIR, "history.db")

stats_lock = Lock()

db = sqlite3.connect(DB_PATH, check_same_thread=False)
db.row_factory = sqlite3.Row

db.execute(
    """
    CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts REAL NOT NULL,
        prediction TEXT NOT NULL,
        confidence REAL NOT NULL,
        model TEXT NOT NULL,
        port REAL,
        packets REAL,
        source TEXT NOT NULL DEFAULT 'single'
    )
    """
)
db.execute(
    "CREATE INDEX IF NOT EXISTS idx_predictions_ts ON predictions(ts)"
)
db.commit()


def _number_or_none(value):

    try:
        number = float(value)
    except (TypeError, ValueError):
        return None

    return number if math.isfinite(number) else None


def record_many(items, source="single"):
    """items: iterable of (prediction, confidence, model_name, features)."""

    now = time.time()

    rows = []

    for prediction, confidence, model_name, features in items:

        features = features or {}

        rows.append((
            now,
            str(prediction).lower(),
            float(confidence),
            model_name,
            _number_or_none(features.get("Dst Port")),
            _number_or_none(features.get("Flow Pkts/s")),
            source
        ))

    with stats_lock:

        db.executemany(
            "INSERT INTO predictions "
            "(ts, prediction, confidence, model, port, packets, source) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            rows
        )

        db.commit()


def record_prediction(prediction, confidence, model_name, features=None):

    record_many(
        [(prediction, confidence, model_name, features)],
        "single"
    )


def history_item(row):

    moment = datetime.fromtimestamp(row["ts"])

    return {
        "id": row["id"],
        "date": moment.strftime("%Y-%m-%d"),
        "time": moment.strftime("%H:%M:%S"),
        "prediction": row["prediction"],
        "result": "DDoS" if row["prediction"] == "ddos" else "Benign",
        "confidence": row["confidence"],
        "model": row["model"],
        "port": row["port"],
        "packets": row["packets"],
        "source": row["source"]
    }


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

        to_record = []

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

            to_record.append((
                prediction,
                confidence,
                model,
                dataframe.iloc[index].to_dict()
            ))

        record_many(to_record, "batch")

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

        totals = db.execute(
            "SELECT COUNT(*) AS n, "
            "SUM(prediction = 'benign') AS benign, "
            "SUM(prediction = 'ddos') AS ddos, "
            "AVG(confidence) AS confidence "
            "FROM predictions"
        ).fetchone()

        rows = db.execute(
            "SELECT * FROM predictions ORDER BY id DESC LIMIT 50"
        ).fetchall()

    return {
        "total_flows": totals["n"] or 0,
        "benign_count": totals["benign"] or 0,
        "ddos_count": totals["ddos"] or 0,
        "average_confidence": totals["confidence"] or 0,
        "history": [history_item(row) for row in rows]
    }


# ==========================================
# HISTORY (filter, search, page)
# ==========================================

@app.get("/api/history")
def get_history(
    limit: int = Query(50, ge=1, le=10000),
    offset: int = Query(0, ge=0),
    verdict: Literal["benign", "ddos"] | None = None,
    model: Literal["model_a", "model_b"] | None = None,
    port: float | None = None
):

    where = []
    params = []

    if verdict:
        where.append("prediction = ?")
        params.append(verdict)

    if model:
        where.append("model = ?")
        params.append(model)

    if port is not None:
        where.append("port = ?")
        params.append(port)

    clause = ("WHERE " + " AND ".join(where)) if where else ""

    with stats_lock:

        total = db.execute(
            f"SELECT COUNT(*) FROM predictions {clause}",
            params
        ).fetchone()[0]

        rows = db.execute(
            f"SELECT * FROM predictions {clause} "
            "ORDER BY id DESC LIMIT ? OFFSET ?",
            params + [limit, offset]
        ).fetchall()

    return {
        "total": total,
        "items": [history_item(row) for row in rows]
    }


# ==========================================
# ANALYTICS (aggregated from stored history)
# ==========================================

@app.get("/api/analytics")
def get_analytics():

    now = time.time()
    start = (int(now // 60) - 59) * 60

    with stats_lock:

        timeline_rows = db.execute(
            "SELECT CAST((ts - ?) / 60 AS INTEGER) AS bucket, "
            "prediction, COUNT(*) AS n "
            "FROM predictions WHERE ts >= ? "
            "GROUP BY bucket, prediction",
            (start, start)
        ).fetchall()

        confidence_rows = db.execute(
            "SELECT MIN(9, MAX(0, CAST((confidence - 0.5) * 20 AS INTEGER))) "
            "AS bin, prediction, COUNT(*) AS n "
            "FROM predictions GROUP BY bin, prediction"
        ).fetchall()

        port_rows = db.execute(
            "SELECT port, prediction, COUNT(*) AS n "
            "FROM predictions WHERE port IS NOT NULL "
            "GROUP BY port, prediction"
        ).fetchall()

        without_port = db.execute(
            "SELECT COUNT(*) FROM predictions WHERE port IS NULL"
        ).fetchone()[0]

    timeline = []

    for index in range(60):
        label = datetime.fromtimestamp(start + index * 60)
        timeline.append({
            "time": label.strftime("%H:%M"),
            "benign": 0,
            "ddos": 0
        })

    for row in timeline_rows:
        index = row["bucket"]
        if 0 <= index < 60 and row["prediction"] in ("benign", "ddos"):
            timeline[index][row["prediction"]] += row["n"]

    confidence = []

    for index in range(10):
        low = 50 + index * 5
        confidence.append({
            "range": f"{low}-{low + 5}%",
            "benign": 0,
            "ddos": 0
        })

    for row in confidence_rows:
        if row["prediction"] in ("benign", "ddos"):
            confidence[row["bin"]][row["prediction"]] += row["n"]

    ports = {}

    for row in port_rows:
        entry = ports.setdefault(
            int(row["port"]),
            {"port": str(int(row["port"])), "benign": 0, "ddos": 0}
        )
        if row["prediction"] in ("benign", "ddos"):
            entry[row["prediction"]] += row["n"]

    top_ports = sorted(
        ports.values(),
        key=lambda item: item["benign"] + item["ddos"],
        reverse=True
    )[:8]

    return {
        "timeline": timeline,
        "confidence": confidence,
        "ports": top_ports,
        "flows_without_port": without_port
    }


# ==========================================
# FEATURE IMPORTANCE (read from the trained models)
# ==========================================

_importance_cache = {}


def feature_importance_for(model_name):

    if model_name in _importance_cache:
        return _importance_cache[model_name]

    model = MODELS[model_name]

    try:

        estimator = model[-1]

        names = [
            str(name).split("__", 1)[-1]
            for name in model[:-1].get_feature_names_out()
        ]

        values = [float(v) for v in estimator.feature_importances_]

        if len(names) != len(values):
            raise ValueError("Feature count mismatch.")

        total = sum(values) or 1.0

        result = {
            "available": True,
            "features": sorted(
                [
                    {"feature": name, "importance": value / total}
                    for name, value in zip(names, values)
                ],
                key=lambda item: item["importance"],
                reverse=True
            )
        }

    except Exception as error:

        result = {"available": False, "reason": str(error), "features": []}

    _importance_cache[model_name] = result

    return result


@app.get("/api/feature-importance")
def feature_importance():

    return {
        name: {
            "name": MODEL_DETAILS[name]["name"],
            "algorithm": MODEL_DETAILS[name]["algorithm"],
            **feature_importance_for(name)
        }
        for name in MODELS
    }


# ==========================================
# COMPARE BOTH MODELS ON ONE FLOW
# ==========================================

class CompareRequest(BaseModel):
    features: dict[str, float]


@app.post("/api/compare")
def compare_models(request: CompareRequest):

    try:

        results = {
            name: predict_one(request.features, name)
            for name in MODELS
        }

    except ValueError as error:

        raise HTTPException(status_code=400, detail=str(error))

    return {
        "results": results,
        "agree": len({r["prediction"] for r in results.values()}) == 1
    }


# ==========================================
# EXPLAIN ONE VERDICT
# ==========================================

class ExplainRequest(BaseModel):
    features: dict[str, float]
    baseline: dict[str, float]
    model: Literal["model_a", "model_b"] = "model_b"


@app.post("/api/explain")
def explain(request: ExplainRequest):

    required = MODEL_FEATURES[request.model]

    for label, values in (
        ("features", request.features),
        ("baseline", request.baseline)
    ):

        missing = [name for name in required if name not in values]

        if missing:
            raise HTTPException(
                status_code=400,
                detail=f"Missing {label}: " + ", ".join(missing)
            )

        if not all(math.isfinite(values[name]) for name in required):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid numeric value in {label}."
            )

    actual = {name: request.features[name] for name in required}

    rows = [actual]

    for name in required:
        changed = dict(actual)
        changed[name] = request.baseline[name]
        rows.append(changed)

    model = MODELS[request.model]

    classes = [str(c).lower() for c in model.classes_]

    probabilities = model.predict_proba(
        pd.DataFrame(rows, columns=required)
    )[:, classes.index("ddos")]

    base = float(probabilities[0])

    effects = [
        {
            "feature": name,
            "value": actual[name],
            "baseline": request.baseline[name],
            "effect": base - float(probabilities[index + 1])
        }
        for index, name in enumerate(required)
    ]

    effects.sort(key=lambda item: abs(item["effect"]), reverse=True)

    return {
        "model": request.model,
        "ddos_probability": base,
        "effects": effects[:10]
    }
