"""Export the original trusted EquiCollect artifacts to a portable inference bundle.
Only run against the pinned upstream artifacts. Pickle can execute code.
"""
import json, pathlib, hashlib, warnings
import joblib, numpy as np, pandas as pd, xgboost as xgb
warnings.filterwarnings("ignore")
root = pathlib.Path(__file__).resolve().parents[1]
models = root / "models"
out = models / "runtime"
out.mkdir(parents=True, exist_ok=True)
pre = joblib.load(models / "equicollect_preprocessor.pkl")
model = joblib.load(models / "equicollect_xgboost.pkl")
booster = model.get_booster()
if hasattr(model, "best_iteration"):
    booster = booster[:model.best_iteration + 1]
booster.save_model(out / "booster.json")
num = pre.named_transformers_["numerical"]
cat = pre.named_transformers_["categorical"]
numcols = list(pre.transformers_[0][2])
catcols = list(pre.transformers_[1][2])
def clean(v):
    if isinstance(v, (np.integer,)): return int(v)
    if isinstance(v, (np.floating,)): return float(v) if np.isfinite(v) else None
    if isinstance(v, np.ndarray): return [clean(x) for x in v]
    return v
schema = {
 "numeric":numcols, "categorical":catcols,
 "medians":clean(num.named_steps["imputer"].statistics_),
 "indicators":clean(num.named_steps["imputer"].indicator_.features_),
 "means":clean(num.named_steps["scaler"].mean_),
 "scales":clean(num.named_steps["scaler"].scale_),
 "categories":[clean(c) for c in cat.named_steps["encoder"].categories_],
 "categorical_fill":cat.named_steps["imputer"].fill_value,
 "sparse_output":bool(pre.sparse_output_),
 "feature_names":list(pre.get_feature_names_out()),
 "source_commit":"9b760d5a4bb1d47ddd4557a7d173a38a05969294",
 "target":"CURE_WITHIN_15_DAYS",
 "versions":{"xgboost":xgb.__version__,"sklearn":__import__("sklearn").__version__}
}
(out / "preprocessor.json").write_text(json.dumps(schema, separators=(",",":")))
rng = np.random.default_rng(42)
cases = []
for i in range(30):
    row = {c: float(schema["medians"][j]) if schema["medians"][j] is not None else 0 for j,c in enumerate(numcols)}
    for j,c in enumerate(catcols): row[c] = str(schema["categories"][j][i % len(schema["categories"][j])])
    for j,c in enumerate(numcols):
        if i % 5 == 0 and j % 4 == 0: row[c] = None
        elif i: row[c] = float(row[c] * rng.uniform(.3,1.7))
    frame = pd.DataFrame([row], columns=list(pre.feature_names_in_))
    transformed = pre.transform(frame)
    prob = float(model.predict_proba(transformed)[0,1])
    contributions = booster.predict(xgb.DMatrix(transformed),pred_contribs=True)[0].tolist()
    if hasattr(transformed,"toarray"): transformed = transformed.toarray()
    cases.append({"input":row,"probability":prob,"transformed":transformed[0].tolist(),"shap":contributions})
(out / "parity.json").write_text(json.dumps(cases,separators=(",",":")))
manifest = {"source_repository":"AaliyanShaikh/EquiCollect","source_commit":schema["source_commit"],"artifacts":{}}
for p in list(models.glob("*.pkl"))+list(out.glob("*.json")):
    if p.name == "manifest.json": continue
    manifest["artifacts"][p.relative_to(root).as_posix()]={"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"bytes":p.stat().st_size}
(out / "manifest.json").write_text(json.dumps(manifest,indent=2))
print(json.dumps({"numeric":numcols,"categorical":catcols,"trees":len(json.loads((out/"booster.json").read_text())["learner"]["gradient_booster"]["model"]["trees"]),"versions":schema["versions"]},indent=2))

