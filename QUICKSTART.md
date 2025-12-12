# Quick Start Guide - Garment Asset Preparation

Get up and running in 5 minutes!

## Installation

### Option 1: Automated Setup (Recommended)

```bash
./setup.sh
```

Follow the prompts to:
- Create a virtual environment (recommended)
- Install required dependencies
- Optionally install MediaPipe and PyTorch

### Option 2: Manual Setup

```bash
# Create virtual environment (optional)
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Optional: GPU acceleration
pip install torch torchvision

# Optional: MediaPipe
pip install mediapipe
```

## Basic Usage

### Command Line (Easiest)

```bash
# Process a single jersey
python garment_preparation.py path/to/your/jersey.jpg

# That's it! Check the assets/ directory for outputs
```

### Python API

```python
from garment_preparation import process_jersey

# Process jersey
metadata = process_jersey('path/to/jersey.jpg')

# Check results
print(f"Dominant color: {metadata['color_analysis']['dominant_colors'][0]}")
```

## Output Files

After processing, you'll find in the `assets/` directory:

1. **jersey_control_full.png** - Processed 512×512 jersey image
2. **jersey_control_segmented.png** - Segmentation mask
3. **jersey_metadata.json** - Complete metadata

## View Examples

```bash
# See all usage examples
python example_usage.py

# Run tests
python test_module.py
```

## Jupyter Notebook

For interactive exploration:

```bash
jupyter notebook garment_preparation_demo.ipynb
```

## Common Commands

```bash
# Custom output directory
python garment_preparation.py jersey.jpg --output-dir my_assets

# Extract more colors
python garment_preparation.py jersey.jpg --n-colors 10

# Get help
python garment_preparation.py --help
```

## Validation

Ensure outputs are ready:

```python
from garment_preparation import validate_outputs

if validate_outputs():
    print("✓ All assets ready for downstream pipeline")
```

## Next Steps

1. **Read README.md** for detailed documentation
2. **Check IMPLEMENTATION.md** for technical details
3. **Try example_usage.py** for code examples
4. **Explore garment_preparation_demo.ipynb** for interactive tutorial

## Troubleshooting

### Dependencies not installed?
```bash
pip install -r requirements.txt
```

### Module import error?
```bash
# Make sure you're in the project directory
cd /path/to/project
python garment_preparation.py --help
```

### Need GPU acceleration?
```bash
pip install torch torchvision
```

## Support

For issues:
1. Check README.md troubleshooting section
2. Review IMPLEMENTATION.md for technical details
3. Ensure all dependencies are installed

---

**Ready to process your first jersey?**

```bash
python garment_preparation.py your_jersey.jpg
```
