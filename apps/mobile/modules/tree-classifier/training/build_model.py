"""Builds the model the app carries: downloads the backbone, adds head.npz and exports 8-bit ONNX.

    pip install -r requirements-build.txt && python build_model.py
"""

import tempfile
from pathlib import Path

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic

from model_def import ONNX, SIZE, load_classifier


def main() -> None:
    ONNX.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        full = Path(folder) / "full.onnx"
        torch.onnx.export(
            load_classifier(), (torch.zeros(1, 3, SIZE, SIZE),), full,
            input_names=["image"], output_names=["scores"], opset_version=17, dynamo=False,
        )
        # Only the matrix products: 8-bit convolutions are slower on phones and here there is just one.
        quantize_dynamic(full, ONNX, op_types_to_quantize=["MatMul", "Gemm"], per_channel=True, weight_type=QuantType.QInt8)
    print(f"{ONNX.name}: {ONNX.stat().st_size / 1e6:.0f} MB")


if __name__ == "__main__":
    main()
