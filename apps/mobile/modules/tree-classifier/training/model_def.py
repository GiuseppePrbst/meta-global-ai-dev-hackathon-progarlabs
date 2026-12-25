"""The tree classifier: an open image backbone plus a small linear head trained on licensed photos.

Shared by train.py and build_model.py, so the phone runs exactly what was measured.
"""

import tempfile
from pathlib import Path

import numpy as np
import open_clip
import torch
from huggingface_hub import hf_hub_download
from onnxruntime.quantization import QuantType, quantize_dynamic

HERE = Path(__file__).parent
MODULE = HERE.parent
HEAD = HERE / "head.npz"
CONFIG = MODULE / "model.json"
ONNX = MODULE / "android/src/main/assets/tree-classifier.onnx"

# BioCLIP (Stevens et al., 2024), MIT licence.
BACKBONE = "imageomics/bioclip"
REVISION = "ce901ab3c6a913f9e9ef94ce6d27761069f4f01c"
SIZE = 224
MEAN = [0.48145466, 0.4578275, 0.40821073]
STD = [0.26862954, 0.26130258, 0.27577711]
OTHER = "other"


class Features(torch.nn.Module):
    """Normalised image to unit-length feature vector."""

    def __init__(self) -> None:
        super().__init__()
        weights = hf_hub_download(BACKBONE, "open_clip_pytorch_model.bin", revision=REVISION)
        self.visual = open_clip.create_model("ViT-B-16", pretrained=weights).visual

    def forward(self, image: torch.Tensor) -> torch.Tensor:
        return torch.nn.functional.normalize(self.visual(image), dim=-1)


class Classifier(torch.nn.Module):
    """Features to one log-score per app label. The head tells apart every training species; the ones
    that are not in the app are then added up into a single `other`."""

    def __init__(self) -> None:
        super().__init__()
        head = np.load(HEAD)
        self.features = Features()
        self.head = torch.nn.Linear(head["weight"].shape[1], head["weight"].shape[0])
        self.head.weight.data = torch.from_numpy(head["weight"])
        self.head.bias.data = torch.from_numpy(head["bias"])
        members = np.eye(head["groups"].max() + 1, dtype=np.float32)[head["groups"]]
        self.register_buffer("members", torch.from_numpy(members))

    def forward(self, image: torch.Tensor) -> torch.Tensor:
        scores = self.head(self.features(image)).softmax(-1)
        return (scores @ self.members).clamp_min(1e-9).log()


def export_int8(model: torch.nn.Module, target: Path) -> None:
    """8-bit ONNX. Only the backbone's matrix products are quantised: 8-bit convolutions are slower on
    phones and there is a single one, and the head is tiny."""
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        full = Path(folder) / "full.onnx"
        torch.onnx.export(
            model.eval(), (torch.zeros(1, 3, SIZE, SIZE),), full,
            input_names=["image"], output_names=["output"], opset_version=17, dynamo=False,
        )
        quantize_dynamic(full, target, op_types_to_quantize=["MatMul"], per_channel=True, weight_type=QuantType.QInt8,
                         nodes_to_exclude=["/MatMul"])
