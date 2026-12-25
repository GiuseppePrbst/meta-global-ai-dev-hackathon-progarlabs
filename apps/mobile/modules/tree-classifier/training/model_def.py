"""The tree classifier: an open image backbone plus a small linear head trained on licensed photos.

Shared by train.py (features) and build_model.py (export), so the phone runs what was measured.
"""

from pathlib import Path

import numpy as np
import open_clip
import torch

HERE = Path(__file__).parent
MODULE = HERE.parent
HEAD = HERE / "head.npz"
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
        from huggingface_hub import hf_hub_download

        weights = hf_hub_download(BACKBONE, "open_clip_pytorch_model.bin", revision=REVISION)
        model = open_clip.create_model("ViT-B-16", pretrained=weights)
        self.visual = model.visual.eval()

    def forward(self, image: torch.Tensor) -> torch.Tensor:
        return torch.nn.functional.normalize(self.visual(image), dim=-1)


class Classifier(torch.nn.Module):
    """Features to one log-score per app label. The head tells apart every training species; the ones
    that are not in the app are then added up into a single `other`."""

    def __init__(self, features: Features, weight: np.ndarray, bias: np.ndarray, groups: np.ndarray) -> None:
        super().__init__()
        self.features = features
        self.head = torch.nn.Linear(weight.shape[1], weight.shape[0])
        self.head.weight.data = torch.from_numpy(weight).float()
        self.head.bias.data = torch.from_numpy(bias).float()
        members = np.eye(groups.max() + 1, dtype=np.float32)[groups]
        self.register_buffer("members", torch.from_numpy(members))

    def forward(self, image: torch.Tensor) -> torch.Tensor:
        scores = self.head(self.features(image)).softmax(-1)
        return (scores @ self.members).clamp_min(1e-9).log()


def load_classifier() -> Classifier:
    head = np.load(HEAD)
    return Classifier(Features(), head["weight"], head["bias"], head["groups"]).eval()
