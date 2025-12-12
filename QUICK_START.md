# Quick Start Guide

## Installation

```bash
# Install dependencies
pip install -r requirements.txt

# For CUDA support (recommended)
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```

## Prerequisites

1. **Jersey Control Image**: Ensure `jersey_control_full.png` exists (from Task 1)
2. **GPU**: CUDA-capable GPU recommended (but CPU works too)
3. **Disk Space**: ~15GB for model weights (auto-downloaded)

## Quick Test (No GPU Required)

```bash
# Run all tests
python test_avatar_generation.py

# Test prompt construction
python avatar_generation.py

# Try examples
python example_usage.py
```

## Basic Usage

```python
from avatar_generation import TresPinasAvatarGenerator

# Initialize (loads models, ~15-20 seconds)
generator = TresPinasAvatarGenerator(device="cuda", dtype="fp16")

# Generate single avatar
avatar = generator.generate_avatar(
    skin_tone="medium",
    body_shape="athletic",
    hair_color="brown",
    hair_style="short",
    age="30s"
)
avatar.save("my_avatar.png")

# Generate batch
variations = [
    {"skin_tone": "light", "age": "20s"},
    {"skin_tone": "dark", "age": "40s"},
    {"skin_tone": "tan", "age": "30s"}
]
avatars = generator.generate_batch(variations)
for i, avatar in enumerate(avatars):
    avatar.save(f"avatar_{i}.png")
```

## Configuration Options

### Attributes (all optional)
- `skin_tone`: "light", "medium", "tan", "dark"
- `body_shape`: "lean", "athletic", "muscular", "average"
- `hair_color`: "blonde", "brown", "black", "red", "gray"
- `hair_style`: "short", "long", "curly", "straight", "bald"
- `age`: "20s", "30s", "40s", "50s"

### Generation Parameters
- `ip_adapter_scale`: 0.0-1.0 (default: 0.75) - Jersey control strength
- `num_inference_steps`: 10-100 (default: 30) - Quality vs speed
- `guidance_scale`: 1.0-20.0 (default: 7.5) - Prompt adherence
- `seed`: int (optional) - For reproducibility
- `width`, `height`: pixels (default: 768×512)

## Examples

### High Quality Avatar
```python
avatar = generator.generate_avatar(
    skin_tone="tan",
    body_shape="athletic",
    hair_color="black",
    age="30s",
    ip_adapter_scale=0.8,      # Stronger jersey control
    num_inference_steps=50,     # Higher quality
    guidance_scale=8.0,         # Better prompt adherence
    seed=42                     # Reproducible
)
```

### Diverse Team
```python
team = generator.generate_batch([
    {"skin_tone": "light", "age": "20s", "hair_color": "blonde", "body_shape": "lean"},
    {"skin_tone": "medium", "age": "30s", "hair_color": "brown", "body_shape": "athletic"},
    {"skin_tone": "tan", "age": "35", "hair_color": "black", "body_shape": "muscular"},
    {"skin_tone": "dark", "age": "40s", "hair_color": "gray", "body_shape": "average"}
], seed_start=100)
```

## Troubleshooting

### CUDA Out of Memory
```python
# Reduce resolution
generator.generate_avatar(..., width=512, height=384)

# Or use CPU (slower)
generator = TresPinasAvatarGenerator(device="cpu", dtype="fp32")
```

### Jersey Not Matching
```python
# Increase IP-Adapter scale
generator.generate_avatar(..., ip_adapter_scale=0.85)
```

### Poor Quality
```python
# More inference steps
generator.generate_avatar(..., num_inference_steps=50)
```

## Files Overview

- **`avatar_generation.py`**: Main implementation
- **`test_avatar_generation.py`**: Unit tests
- **`example_usage.py`**: Usage examples
- **`requirements.txt`**: Dependencies
- **`README.md`**: Full documentation
- **`IMPLEMENTATION.md`**: Technical details

## Performance

**RTX 3090, FP16, 30 steps:**
- First generation: ~15-20 seconds
- Subsequent: ~10-12 seconds
- Batch of 10: ~2 minutes

**Memory:**
- VRAM: ~8-10 GB
- RAM: ~4-6 GB
- Disk: ~15 GB (models)

## Support

For detailed documentation:
- User guide: `README.md`
- Technical docs: `IMPLEMENTATION.md`
- Test verification: `TICKET_VERIFICATION.md`

For issues:
1. Check error messages (they include solutions)
2. Verify `jersey_control_full.png` exists
3. Ensure dependencies installed
4. Try CPU mode if CUDA issues

## Next Steps

1. ✅ Install dependencies
2. ✅ Run tests to verify setup
3. ✅ Ensure jersey_control_full.png available
4. ✅ Generate first avatar
5. ✅ Experiment with parameters
6. ✅ Generate diverse team

Happy avatar generating! 🏃‍♂️🏃‍♀️
