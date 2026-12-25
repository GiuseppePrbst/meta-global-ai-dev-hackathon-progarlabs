"""Builds the model the app carries: downloads the backbone, adds head.npz and exports it.

    pip install -r requirements-build.txt && python build_model.py
"""

from model_def import ONNX, Classifier, export_int8

if __name__ == "__main__":
    export_int8(Classifier(), ONNX)
    print(f"{ONNX.name}: {ONNX.stat().st_size / 1e6:.0f} MB")
