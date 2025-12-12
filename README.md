# Garment Asset Preparation

Comprehensive pipeline for preparing jersey assets for downstream image generation and processing pipelines.

## Features

- **Background Removal**: Automatic background removal using rembg
- **Image Normalization**: Resize and center garments on 512×512 canvas
- **Segmentation**: Body-part segmentation with contour or MediaPipe methods
- **Color Analysis**: Extract dominant colors and detect gradients
- **Pattern Detection**: Analyze pattern complexity and reflective elements
- **Metadata Generation**: Comprehensive JSON metadata for downstream use

## Installation

### Prerequisites

- Python 3.8+
- pip

### Install Dependencies

```bash
pip install -r requirements.txt
```

### Optional Dependencies

For GPU acceleration (recommended for faster processing):
```bash
pip install torch torchvision
```

For MediaPipe segmentation:
```bash
pip install mediapipe
```

## Usage

### Command Line Interface

Basic usage:
```bash
python garment_preparation.py input_jersey.jpg
```

With custom output directory:
```bash
python garment_preparation.py input_jersey.jpg --output-dir ./my_assets
```

Using MediaPipe segmentation:
```bash
python garment_preparation.py input_jersey.jpg --segmentation-method mediapipe
```

Extract more dominant colors:
```bash
python garment_preparation.py input_jersey.jpg --n-colors 10
```

Skip output validation:
```bash
python garment_preparation.py input_jersey.jpg --no-validate
```

### Python API

```python
from garment_preparation import process_jersey, validate_outputs

# Process a jersey image
metadata = process_jersey(
    input_path='path/to/jersey.jpg',
    output_dir='assets',
    segmentation_method='contour',
    n_colors=5,
    validate=True
)

# Access metadata
print(f"Dominant color: {metadata['color_analysis']['dominant_colors'][0]}")
print(f"Pattern complexity: {metadata['pattern_analysis']['pattern_complexity']}")
print(f"Sleeve type: {metadata['garment_features']['sleeve_type']}")

# Validate outputs later
validate_outputs([
    'assets/jersey_control_full.png',
    'assets/jersey_control_segmented.png',
    'assets/jersey_metadata.json'
])
```

### Individual Functions

```python
from garment_preparation import (
    prepare_jersey_asset,
    create_jersey_segmentation_mask,
    extract_dominant_color,
    check_pattern_complexity
)

# Step 1: Prepare asset
image_array = prepare_jersey_asset(
    'input.jpg',
    'assets/jersey_control_full.png'
)

# Step 2: Create segmentation mask
mask = create_jersey_segmentation_mask(
    image_array,
    'assets/jersey_control_segmented.png',
    method='contour'
)

# Step 3: Extract colors
color_info = extract_dominant_color(image_array, n_colors=5)

# Step 4: Check patterns
pattern_info = check_pattern_complexity(image_array)
```

## Output Files

The pipeline generates three main outputs in the specified output directory:

1. **jersey_control_full.png**: Processed jersey with background removed, normalized to 512×512
2. **jersey_control_segmented.png**: Segmentation mask showing different garment parts
3. **jersey_metadata.json**: Comprehensive metadata file

### Metadata Structure

```json
{
  "source_image": "path/to/input.jpg",
  "processing_date": "2024-01-01T12:00:00",
  "color_analysis": {
    "dominant_colors": [[255, 0, 0], [0, 0, 255]],
    "color_percentages": [65.3, 34.7],
    "gradient_direction": "horizontal",
    "gradient_strength": 0.45
  },
  "pattern_analysis": {
    "has_pattern": true,
    "pattern_complexity": 0.67,
    "has_reflective_elements": false,
    "texture_score": 0.42,
    "edge_density": 0.23
  },
  "garment_features": {
    "sleeve_type": "short_sleeve",
    "neckline": "crew_neck",
    "fit_profile": "regular",
    "aspect_ratio": 1.15,
    "coverage": 0.38
  },
  "output_files": {
    "full_asset": "assets/jersey_control_full.png",
    "segmentation_mask": "assets/jersey_control_segmented.png",
    "metadata": "assets/jersey_metadata.json"
  }
}
```

## Segmentation Methods

### Contour-based (Default)

Fast, reliable segmentation using OpenCV contour analysis:
- Detects main garment body
- Identifies sleeves, collar, body, and hem
- Uses geometric heuristics for part classification

### MediaPipe-based

Advanced segmentation using MediaPipe (optional):
- More accurate for complex garments
- Requires additional dependency installation
- Currently falls back to contour method for garment parts

## GPU Support

The module includes GPU safeguards and will automatically detect:
- OpenCV CUDA support
- PyTorch CUDA availability

GPU acceleration is optional but recommended for:
- Faster background removal (rembg)
- Quicker segmentation processing
- Large batch processing

## Validation

The pipeline includes built-in validation to ensure all outputs are generated correctly:

```python
from garment_preparation import validate_outputs

# Validate default outputs
validate_outputs()

# Validate custom outputs
validate_outputs([
    'custom/path/jersey_control_full.png',
    'custom/path/jersey_control_segmented.png',
    'custom/path/jersey_metadata.json'
])
```

## Troubleshooting

### Common Issues

**Issue**: `ImportError: No module named 'rembg'`
```bash
pip install rembg
```

**Issue**: Background removal fails or is slow
- Solution: Ensure you have enough RAM (4GB+ recommended)
- For GPU acceleration, install: `pip install torch`

**Issue**: Segmentation mask is empty
- Ensure input image has sufficient contrast
- Try using a higher quality input image
- Check that the garment is clearly visible

**Issue**: Color extraction returns unexpected results
- Install scikit-learn: `pip install scikit-learn`
- Increase `n_colors` parameter for more detailed analysis

## Dependencies

### Required
- **opencv-python**: Image processing and segmentation
- **numpy**: Array operations
- **Pillow**: Image I/O
- **rembg**: Background removal
- **scikit-learn**: Color clustering

### Optional
- **mediapipe**: Advanced segmentation (not currently used for garment parts)
- **torch**: GPU acceleration for rembg

## Architecture

```
garment_preparation.py
├── prepare_jersey_asset()          # Background removal & normalization
├── create_jersey_segmentation_mask() # Segmentation
│   ├── _create_contour_based_segmentation()
│   └── _create_mediapipe_segmentation()
├── extract_dominant_color()        # Color analysis
│   └── _analyze_gradient()
├── check_pattern_complexity()      # Pattern detection
│   ├── _calculate_texture_complexity()
│   ├── _detect_patterns()
│   └── _detect_reflective_elements()
├── analyze_garment_features()      # Feature extraction
├── create_jersey_metadata()        # Metadata persistence
├── validate_outputs()              # Output validation
└── process_jersey()                # Complete pipeline
```

## Example: Electric Rush Jersey

For the Electric Rush jersey specifically:

```bash
# Process the Electric Rush jersey
python garment_preparation.py electric_rush_jersey.jpg --n-colors 7

# Expected outputs:
# - assets/jersey_control_full.png (512×512, no background)
# - assets/jersey_control_segmented.png (color-coded parts)
# - assets/jersey_metadata.json (full metadata)
```

## Integration with Downstream Pipelines

Before running downstream pipelines, validate outputs:

```python
from garment_preparation import validate_outputs

# Ensure all required files exist
if validate_outputs():
    # Safe to proceed with downstream processing
    run_downstream_pipeline()
else:
    print("Error: Missing required asset files")
```

## Performance Tips

1. **Use GPU**: Install PyTorch for 2-3x faster background removal
2. **Batch Processing**: Process multiple jerseys in sequence
3. **Cache Results**: Metadata JSON allows skipping reprocessing
4. **Optimize Images**: Use high-quality inputs (1000px+ recommended)

## License

This module is part of the garment asset preparation pipeline.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Validate your input image quality
3. Ensure all dependencies are installed
4. Review the metadata output for diagnostic information
