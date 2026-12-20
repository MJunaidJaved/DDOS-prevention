
import joblib
import os

models = [
    "../models/model_a_all_features.pkl",
    "../models/model_b_clean_features.pkl"
]

for model_path in models:

    print("\n" + "=" * 50)
    print("MODEL:", os.path.basename(model_path))
    print("=" * 50)

    model = joblib.load(model_path)

    print("Model type:", type(model))
    print("Number of features:",
          getattr(model, "n_features_in_", "Not available"))

    print("Feature names:",
          getattr(model, "feature_names_in_", "Not available"))

    print("Classes:",
          getattr(model, "classes_", "Not available"))

    if hasattr(model, "steps"):
        print("\nPipeline steps:")

        for name, step in model.steps:
            print(name, ":", type(step))
