"""Download the diffusion models the texture pass uses.

About 9.5 GB, into atlas/.models/ — inside the repo and gitignored, so it is
obvious where the space went and one `rm -rf` gets it back.

    atlas/.venv/bin/python atlas/fetch_models.py
"""

from pathlib import Path

from huggingface_hub import snapshot_download

ROOT = Path(__file__).parent / ".models"

# Half-precision weights only. Full precision is twice the download and no
# better on Apple silicon.
snapshot_download(
    "stabilityai/stable-diffusion-xl-base-1.0",
    local_dir=ROOT / "sdxl-base",
    allow_patterns=[
        "model_index.json",
        "scheduler/*",
        "tokenizer/*",
        "tokenizer_2/*",
        "text_encoder/config.json",
        "text_encoder/model.fp16.safetensors",
        "text_encoder_2/config.json",
        "text_encoder_2/model.fp16.safetensors",
        "unet/config.json",
        "unet/diffusion_pytorch_model.fp16.safetensors",
        "vae/config.json",
        "vae/diffusion_pytorch_model.fp16.safetensors",
    ],
)
# The stock SDXL VAE overflows in half precision; this one is the standard fix.
snapshot_download(
    "madebyollin/sdxl-vae-fp16-fix",
    local_dir=ROOT / "sdxl-vae-fp16-fix",
    allow_patterns=["config.json", "diffusion_pytorch_model.safetensors"],
)
# Tile ControlNet: holds the generated image to the layout of the one it is
# given, which is what lets the restyle be strong without moving the coast.
snapshot_download(
    "xinsir/controlnet-tile-sdxl-1.0",
    local_dir=ROOT / "controlnet-tile-sdxl",
    allow_patterns=["config.json", "diffusion_pytorch_model.safetensors"],
)
print("models ready in", ROOT)
