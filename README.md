# Tres Pinas Avatar Generator

Generate realistic avatar images featuring the Electric Rush triathlon jersey using Stable Diffusion XL and IP-Adapter technology.

## Features

- **SDXL-based Generation**: Uses Stable Diffusion XL base model for high-quality outputs
- **IP-Adapter Control**: Precise jersey appearance control using reference images
- **Locked Jersey Design**: Ensures consistent Electric Rush jersey (teal→electric pink gradient, fitted triathlon cut, reflective trim)
- **Customizable Attributes**: Vary skin tone, body shape, hair color/style, and age
- **Batch Generation**: Generate multiple avatar variations efficiently
- **Memory Optimized**: FP16 precision and CUDA optimizations for performance
- **Error Handling**: Graceful handling of missing GPU or assets
- **Test Suite**: Dry-run mode for testing without GPU

## Requirements

```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
pip install diffusers transformers accelerate safetensors pillow
```

## Prerequisites

1. **Jersey Control Image**: Ensure `jersey_control_full.png` exists in the project directory (from Task 1)
2. **CUDA Support**: GPU with CUDA support recommended for optimal performance
3. **Disk Space**: ~15GB for model weights (downloaded automatically on first run)

## Usage

### Basic Generation

```python
from avatar_generation import TresPinasAvatarGenerator

# Initialize generator
generator = TresPinasAvatarGenerator(device="cuda", dtype="fp16")

# Generate single avatar
avatar = generator.generate_avatar(
    skin_tone="medium",
    body_shape="athletic",
    hair_color="brown",
    hair_style="short",
    age="30s"
)

# Save the result
avatar.save("avatar.png")
```

### Batch Generation

```python
# Define variations
variations = [
    {"skin_tone": "light", "age": "20s", "hair_color": "blonde", "body_shape": "lean"},
    {"skin_tone": "dark", "age": "40s", "hair_color": "black", "body_shape": "muscular"},
    {"skin_tone": "tan", "age": "30s", "hair_color": "brown", "body_shape": "athletic"}
]

# Generate batch
avatars = generator.generate_batch(variations, seed_start=42)

# Save results
for i, avatar in enumerate(avatars):
    avatar.save(f"avatar_{i}.png")
```

### Custom Parameters

```python
# Fine-tune generation parameters
avatar = generator.generate_avatar(
    skin_tone="medium",
    body_shape="athletic",
    hair_color="brown",
    hair_style="short",
    age="30s",
    ip_adapter_scale=0.8,        # Increase jersey control strength
    num_inference_steps=50,       # More steps for higher quality
    guidance_scale=8.0,           # Stronger prompt adherence
    seed=12345,                   # Reproducible results
    width=768,
    height=512
)
```

## Testing Without GPU

Use dry-run mode to test prompt construction without loading models:

```python
# Initialize in dry-run mode
generator = TresPinasAvatarGenerator(dry_run=True)

# Test prompt building
positive, negative = generator.build_prompt(
    skin_tone="tan",
    body_shape="athletic",
    hair_color="black",
    age="30s"
)

print(positive)
print(negative)
```

Run the built-in test suite:

```bash
python avatar_generation.py
```

## Configuration

### Attribute Options

- **skin_tone**: `"light"`, `"medium"`, `"tan"`, `"dark"`, or any descriptive term
- **body_shape**: `"lean"`, `"athletic"`, `"muscular"`, `"average"`, or custom
- **hair_color**: `"blonde"`, `"brown"`, `"black"`, `"red"`, `"gray"`, etc.
- **hair_style**: `"short"`, `"long"`, `"curly"`, `"straight"`, `"bald"`, etc.
- **age**: `"20s"`, `"30s"`, `"40s"`, `"50s"`, or similar

### Generation Parameters

- **ip_adapter_scale** (default: 0.75): Control strength of jersey reference (0.0-1.0)
- **num_inference_steps** (default: 30): Denoising steps (higher = better quality, slower)
- **guidance_scale** (default: 7.5): Prompt adherence strength
- **width** (default: 768): Output width in pixels
- **height** (default: 512): Output height in pixels
- **seed**: Random seed for reproducibility

## Architecture

### Models Used

- **Base Model**: `stabilityai/stable-diffusion-xl-base-1.0`
- **IP-Adapter**: `h94/IP-Adapter` (SDXL Plus variant)
- **Image Encoder**: CLIP ViT-H

### Pipeline Flow

1. Load SDXL base model with FP16 precision
2. Load IP-Adapter weights for image conditioning
3. Load jersey control image (`jersey_control_full.png`)
4. Build prompts with locked jersey details + variable attributes
5. Generate image using IP-Adapter guidance
6. Return 768×512 PIL Image

### Memory Optimizations

- FP16 precision (halves memory usage)
- VAE slicing (reduces VRAM peaks)
- Model CPU offloading (for limited VRAM)
- Pipeline caching (reuse across generations)

## Error Handling

The generator handles common issues:

- **Missing CUDA**: Clear error with fallback to CPU
- **Missing Jersey Control**: Descriptive error pointing to Task 1 requirement
- **Out of Memory**: Suggestions for reducing resolution or batch size
- **Model Download Failures**: Automatic retry with informative messages

## Performance

Typical generation times (RTX 3090, 30 steps):
- Single avatar: ~10-15 seconds
- Batch of 10: ~2 minutes

## Troubleshooting

### CUDA Out of Memory

```python
# Reduce resolution
avatar = generator.generate_avatar(..., width=512, height=384)

# Or use CPU (slower)
generator = TresPinasAvatarGenerator(device="cpu", dtype="fp32")
```

### Jersey Details Not Matching

```python
# Increase IP-Adapter scale
avatar = generator.generate_avatar(..., ip_adapter_scale=0.85)
```

### Poor Image Quality

```python
# Increase inference steps
avatar = generator.generate_avatar(..., num_inference_steps=50)
```

## License

This project uses pre-trained models with their respective licenses:
- SDXL: CreativeML Open RAIL++-M License
- IP-Adapter: Apache 2.0

## Credits

- Tres Pinas Triathlon Club
- Stability AI (SDXL)
- Tencent ARC (IP-Adapter)
