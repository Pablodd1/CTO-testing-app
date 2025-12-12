#!/usr/bin/env python3
"""
Example usage script for the garment preparation module.

This script demonstrates how to use the module in different scenarios.
"""

import sys
import os
from pathlib import Path


def example_basic_usage():
    """Example 1: Basic usage with default settings"""
    print("="*60)
    print("EXAMPLE 1: Basic Usage")
    print("="*60)
    print("""
from garment_preparation import process_jersey

# Process a jersey with default settings
metadata = process_jersey('input_jersey.jpg')

# The pipeline will:
# 1. Remove background
# 2. Normalize to 512×512
# 3. Create segmentation mask
# 4. Extract dominant colors
# 5. Analyze patterns
# 6. Save metadata

# Outputs:
# - assets/jersey_control_full.png
# - assets/jersey_control_segmented.png
# - assets/jersey_metadata.json
    """)


def example_custom_settings():
    """Example 2: Custom settings and output directory"""
    print("="*60)
    print("EXAMPLE 2: Custom Settings")
    print("="*60)
    print("""
from garment_preparation import process_jersey

# Process with custom settings
metadata = process_jersey(
    input_path='electric_rush_jersey.jpg',
    output_dir='my_assets',
    segmentation_method='contour',  # or 'mediapipe'
    n_colors=7,  # Extract 7 dominant colors
    validate=True  # Validate outputs
)

# Access metadata
print(f"Dominant color: {metadata['color_analysis']['dominant_colors'][0]}")
print(f"Sleeve type: {metadata['garment_features']['sleeve_type']}")
    """)


def example_step_by_step():
    """Example 3: Step-by-step processing"""
    print("="*60)
    print("EXAMPLE 3: Step-by-Step Processing")
    print("="*60)
    print("""
from garment_preparation import (
    prepare_jersey_asset,
    create_jersey_segmentation_mask,
    extract_dominant_color,
    check_pattern_complexity,
    analyze_garment_features,
    create_jersey_metadata
)

# Step 1: Prepare asset (background removal & normalization)
image_array = prepare_jersey_asset(
    'input_jersey.jpg',
    'assets/jersey_control_full.png',
    target_size=512
)

# Step 2: Create segmentation mask
segmentation_mask = create_jersey_segmentation_mask(
    image_array,
    'assets/jersey_control_segmented.png',
    method='contour'
)

# Step 3: Extract dominant colors and gradient
color_info = extract_dominant_color(image_array, n_colors=5)
print(f"Dominant colors: {color_info['dominant_colors']}")
print(f"Gradient: {color_info['gradient_direction']}")

# Step 4: Check pattern complexity
pattern_info = check_pattern_complexity(image_array)
print(f"Pattern complexity: {pattern_info['pattern_complexity']}")
print(f"Has reflective elements: {pattern_info['has_reflective_elements']}")

# Step 5: Analyze garment features
garment_features = analyze_garment_features(image_array, segmentation_mask)
print(f"Sleeve type: {garment_features['sleeve_type']}")
print(f"Neckline: {garment_features['neckline']}")

# Step 6: Create metadata
metadata = create_jersey_metadata(
    input_path='input_jersey.jpg',
    output_path='assets/jersey_metadata.json',
    color_info=color_info,
    pattern_info=pattern_info,
    garment_features=garment_features
)
    """)


def example_validation():
    """Example 4: Output validation"""
    print("="*60)
    print("EXAMPLE 4: Output Validation")
    print("="*60)
    print("""
from garment_preparation import validate_outputs, process_jersey

# Process jersey
metadata = process_jersey('input_jersey.jpg', validate=True)

# Or validate separately later
if validate_outputs():
    print("✓ All outputs are ready")
    # Safe to proceed with downstream pipelines
else:
    print("✗ Some outputs are missing")
    # Need to re-process

# Validate custom paths
custom_files = [
    'custom/jersey_control_full.png',
    'custom/jersey_control_segmented.png',
    'custom/jersey_metadata.json'
]
validate_outputs(custom_files)
    """)


def example_batch_processing():
    """Example 5: Batch processing multiple jerseys"""
    print("="*60)
    print("EXAMPLE 5: Batch Processing")
    print("="*60)
    print("""
from garment_preparation import process_jersey
from pathlib import Path

# List of jersey images
jersey_files = Path('input_jerseys').glob('*.jpg')

# Process each jersey
for jersey_path in jersey_files:
    jersey_name = jersey_path.stem
    output_dir = f'assets/{jersey_name}'
    
    print(f"Processing {jersey_name}...")
    
    try:
        metadata = process_jersey(
            input_path=str(jersey_path),
            output_dir=output_dir,
            validate=True
        )
        print(f"✓ {jersey_name} processed successfully")
    except Exception as e:
        print(f"✗ Failed to process {jersey_name}: {e}")

print("Batch processing complete!")
    """)


def example_gpu_check():
    """Example 6: Check GPU availability"""
    print("="*60)
    print("EXAMPLE 6: GPU Availability Check")
    print("="*60)
    print("""
from garment_preparation import check_gpu_availability

# Check GPU status
gpu_status = check_gpu_availability()

if gpu_status['cuda_available']:
    print("✓ CUDA GPU available - processing will be faster")
else:
    print("CPU only - processing may be slower")

# The module automatically uses GPU when available
# No additional configuration needed
    """)


def example_error_handling():
    """Example 7: Error handling"""
    print("="*60)
    print("EXAMPLE 7: Error Handling")
    print("="*60)
    print("""
from garment_preparation import (
    process_jersey,
    GarmentPreparationError
)

try:
    metadata = process_jersey('input_jersey.jpg')
    print("✓ Processing successful")
except GarmentPreparationError as e:
    print(f"Garment preparation error: {e}")
    # Handle specific garment preparation errors
except FileNotFoundError as e:
    print(f"File not found: {e}")
    # Handle missing input file
except Exception as e:
    print(f"Unexpected error: {e}")
    # Handle other errors
    """)


def example_cli_usage():
    """Example 8: Command-line interface"""
    print("="*60)
    print("EXAMPLE 8: CLI Usage")
    print("="*60)
    print("""
# Basic usage
$ python garment_preparation.py input_jersey.jpg

# Custom output directory
$ python garment_preparation.py input_jersey.jpg --output-dir my_assets

# More colors
$ python garment_preparation.py input_jersey.jpg --n-colors 10

# MediaPipe segmentation (if installed)
$ python garment_preparation.py input_jersey.jpg --segmentation-method mediapipe

# Skip validation
$ python garment_preparation.py input_jersey.jpg --no-validate

# Help
$ python garment_preparation.py --help
    """)


def main():
    """Display all examples"""
    print("\n")
    print("╔" + "="*58 + "╗")
    print("║" + " "*58 + "║")
    print("║" + "  GARMENT PREPARATION MODULE - USAGE EXAMPLES  ".center(58) + "║")
    print("║" + " "*58 + "║")
    print("╚" + "="*58 + "╝")
    print("\n")
    
    examples = [
        example_basic_usage,
        example_custom_settings,
        example_step_by_step,
        example_validation,
        example_batch_processing,
        example_gpu_check,
        example_error_handling,
        example_cli_usage
    ]
    
    for i, example_func in enumerate(examples, 1):
        if i > 1:
            print("\n")
        example_func()
    
    print("\n" + "="*60)
    print("For more information, see README.md or run:")
    print("  python garment_preparation.py --help")
    print("="*60 + "\n")


if __name__ == '__main__':
    main()
