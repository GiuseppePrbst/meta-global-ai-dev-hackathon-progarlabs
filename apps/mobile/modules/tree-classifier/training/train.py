"""Trains the head and measures it exactly as the phone runs it: same photo preparation, same 8-bit
backbone. Writes head.npz and metrics.json; the acceptance threshold lives in ../model.json.

    pip install -r requirements-train.txt && python train.py CACHE_FOLDER

Every photo is scored by a head that never saw that observer's photos (5 folds grouped by observer), so
the same tree photographed twice cannot be on both sides.
"""

import csv
import hashlib
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import onnxruntime
import requests
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold

from model_def import CONFIG, HEAD, HERE, MEAN, OTHER, SIZE, STD, Features, export_int8

FOLDS = 5
REGULARISATION = 100


def download(url: str, folder: Path) -> Path:
    path = folder / f"{hashlib.md5(url.encode()).hexdigest()}.jpg"
    if not path.exists():
        response = requests.get(url, timeout=30)
        response.raise_for_status()
        path.write_bytes(response.content)
    return path


def resize(image: np.ndarray, size: int) -> np.ndarray:
    """Bilinear without smoothing, like Android's Bitmap.createScaledBitmap."""
    side = image.shape[0]
    at = np.clip((np.arange(size) + 0.5) * side / size - 0.5, 0, side - 1)
    low = np.floor(at).astype(int)
    high = np.minimum(low + 1, side - 1)
    mix = (at - low).astype(np.float32)
    image = image[low] * (1 - mix)[:, None, None] + image[high] * mix[:, None, None]
    return image[:, low] * (1 - mix)[None, :, None] + image[:, high] * mix[None, :, None]


def prepare(path: Path) -> np.ndarray:
    """The same steps as PhotoTensor.kt."""
    photo = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    shrink = max(1, min(photo.size) // (2 * SIZE))
    photo = photo.reduce(2 ** (shrink.bit_length() - 1))
    side = min(photo.size)
    left, top = (photo.width - side) // 2, (photo.height - side) // 2
    square = np.asarray(photo.crop((left, top, left + side, top + side)), np.float32)
    while square.shape[0] >= 2 * SIZE:
        square = resize(square, round(square.shape[0] / 2))
    values = (resize(square, SIZE) / 255 - np.float32(MEAN)) / np.float32(STD)
    return values.transpose(2, 0, 1)[None]


def extract(photos: list[dict], cache: Path) -> np.ndarray:
    with ThreadPoolExecutor(16) as pool:
        paths = list(pool.map(lambda photo: download(photo["url"], cache), photos))
    backbone = cache / "features.onnx"
    export_int8(Features(), backbone)
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 1
    session = onnxruntime.InferenceSession(backbone, options)
    with ThreadPoolExecutor() as pool:
        return np.concatenate(list(pool.map(lambda path: session.run(None, {"image": prepare(path)})[0], paths)))


def fit(features: np.ndarray, species: np.ndarray) -> LogisticRegression:
    return LogisticRegression(C=REGULARISATION, max_iter=1000, class_weight="balanced").fit(features, species)


def measure(scores: np.ndarray, truth: np.ndarray, species: np.ndarray, labels: list[str], accept_at: float) -> dict:
    trees = len(labels) - 1
    best = scores[:, :trees].argmax(1)
    accepted = scores[:, :trees].max(1) >= accept_at
    known = truth < trees
    right = accepted & (best == truth)

    def summary(rows: np.ndarray) -> dict:
        return {
            "photos": int(rows.sum()),
            "right": round(float(right[rows].mean()), 3),
            "wrong": round(float((accepted & ~right)[rows].mean()), 3),
            "abstained": round(float((~accepted)[rows].mean()), 3),
        }

    others = {}
    for name in sorted(set(species[~known])):
        rows = species == name
        others[name] = {"photos": int(rows.sum()), "accepted": round(float(accepted[rows].mean()), 3)}
    return {
        "acceptAt": accept_at,
        "suggestionsThatAreRight": round(float(right.sum() / accepted.sum()), 3),
        "catalogTrees": summary(known),
        "byTree": {label: summary(truth == i) for i, label in enumerate(labels[:trees])},
        "otherSubjects": {"photos": int((~known).sum()), "wronglyAccepted": round(float(accepted[~known].mean()), 3)},
        "byOtherSubject": others,
    }


def main() -> None:
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    config = json.loads(CONFIG.read_text())
    labels = config["labels"]
    with open(HERE / "photos.csv", encoding="utf-8", newline="") as file:
        photos = list(csv.DictReader(file))
    species = np.array([photo["subject"] for photo in photos])
    truth = np.array([labels.index(name if name in labels else OTHER) for name in species])
    observers = np.array([photo["author"].strip().lower() or photo["url"] for photo in photos])
    features = extract(photos, cache)

    def app_scores(head: LogisticRegression, rows: np.ndarray) -> np.ndarray:
        groups = [labels.index(name if name in labels else OTHER) for name in head.classes_]
        return head.predict_proba(features[rows]) @ np.eye(len(labels))[groups]

    scores = np.zeros((len(photos), len(labels)))
    for train, test in StratifiedGroupKFold(FOLDS, shuffle=True, random_state=0).split(features, species, observers):
        scores[test] = app_scores(fit(features[train], species[train]), test)
    metrics = {
        **measure(scores, truth, species, labels, config["acceptAt"]),
        "byThreshold": {
            str(at): {key: measured[key] for key in ("suggestionsThatAreRight", "catalogTrees", "otherSubjects")}
            for at in (0.5, 0.6, 0.7, 0.8, 0.9)
            for measured in [measure(scores, truth, species, labels, at)]
        },
    }
    (HERE / "metrics.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    head = fit(features, species)
    np.savez(
        HEAD,
        weight=head.coef_.astype(np.float32),
        bias=head.intercept_.astype(np.float32),
        groups=np.array([labels.index(name if name in labels else OTHER) for name in head.classes_]),
    )
    print(json.dumps(metrics, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
