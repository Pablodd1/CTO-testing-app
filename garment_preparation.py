#!/usr/bin/env python3
"""
Garment Asset Preparation Module

This module provides functionality to prepare jersey assets for downstream pipelines:
- Background removal and normalization
- Segmentation mask generation
- Color extraction and gradient analysis
- Pattern complexity detection
- Metadata persistence
"""

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Dict, List, Tuple, Optional

import cv2
import numpy as np
from PIL import Image
from rembg import remove

try:
    from sklearn.cluster import KMeans
except ImportError:
    print("Warning: scikit-learn not installed. Color extraction will use simple methods.")
    KMeans = None


class GarmentPreparationError(Exception):
    """Custom exception for garment preparation errors"""
    pass


def check_gpu_availability() -> Dict[str, bool]:
    """
    Check GPU availability for various backends with safeguards.
    
    Returns:
        Dict with GPU availability status for different backends
    """
    gpu_status = {
        'opencv_cuda': False,
        'cuda_available': False
    }
    
    try:
        # Check OpenCV CUDA support
        gpu_status['opencv_cuda'] = cv2.cuda.getCudaEnabledDeviceCount() > 0
    except:
        pass
    
    try:
        # Check if CUDA is available (for potential future use)
        import torch
        gpu_status['cuda_available'] = torch.cuda.is_available()
    except ImportError:
        pass
    
    return gpu_status


def prepare_jersey_asset(
    input_path: str,
    output_path: str = "assets/jersey_control_full.png",
    target_size: int = 512,
    background_color: Tuple[int, int, int, int] = (255, 255, 255, 0)
) -> np.ndarray:
    """
    Load raw flat-lay jersey image, remove background, normalize to 512×512 centered canvas.
    
    Args:
        input_path: Path to input jersey image
        output_path: Path to save processed image
        target_size: Target dimension for square canvas (default: 512)
        background_color: RGBA background color (default: transparent white)
    
    Returns:
        Processed image as numpy array
    
    Raises:
        GarmentPreparationError: If image processing fails
    """
    print(f"[1/4] Preparing jersey asset from: {input_path}")
    
    # Validate input
    if not os.path.exists(input_path):
        raise GarmentPreparationError(f"Input file not found: {input_path}")
    
    try:
        # Load image
        with open(input_path, 'rb') as f:
            input_data = f.read()
        
        # Remove background using rembg
        print("  - Removing background...")
        output_data = remove(input_data)
        
        # Convert to PIL Image
        image = Image.open(io.BytesIO(output_data)).convert('RGBA')
        
        # Get dimensions
        width, height = image.size
        max_dim = max(width, height)
        
        # Calculate scaling to fit within target_size while maintaining aspect ratio
        if max_dim > target_size:
            scale = target_size / max_dim
            new_width = int(width * scale)
            new_height = int(height * scale)
            image = image.resize((new_width, new_height), Image.LANCZOS)
            width, height = new_width, new_height
        
        # Create centered canvas
        print(f"  - Normalizing to {target_size}×{target_size} canvas...")
        canvas = Image.new('RGBA', (target_size, target_size), background_color)
        
        # Calculate position to center the image
        x_offset = (target_size - width) // 2
        y_offset = (target_size - height) // 2
        
        # Paste image onto canvas
        canvas.paste(image, (x_offset, y_offset), image)
        
        # Ensure output directory exists
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        # Save result
        canvas.save(output_path, 'PNG')
        print(f"  ✓ Saved to: {output_path}")
        
        # Return as numpy array for further processing
        return np.array(canvas)
        
    except Exception as e:
        raise GarmentPreparationError(f"Failed to prepare jersey asset: {str(e)}")


def create_jersey_segmentation_mask(
    image_array: np.ndarray,
    output_path: str = "assets/jersey_control_segmented.png",
    method: str = "contour"
) -> np.ndarray:
    """
    Generate segmentation mask for jersey body parts using contour heuristics.
    
    Args:
        image_array: Input image as numpy array (RGBA)
        output_path: Path to save segmentation mask
        method: Segmentation method ('contour' or 'mediapipe')
    
    Returns:
        Segmentation mask as numpy array
    
    Raises:
        GarmentPreparationError: If segmentation fails
    """
    print(f"[2/4] Creating jersey segmentation mask (method: {method})...")
    
    try:
        # Convert to BGR for OpenCV
        if image_array.shape[2] == 4:  # RGBA
            alpha = image_array[:, :, 3]
            bgr = cv2.cvtColor(image_array[:, :, :3], cv2.COLOR_RGB2BGR)
        else:
            bgr = cv2.cvtColor(image_array, cv2.COLOR_RGB2BGR)
            alpha = np.ones(image_array.shape[:2], dtype=np.uint8) * 255
        
        if method == "contour":
            mask = _create_contour_based_segmentation(bgr, alpha)
        elif method == "mediapipe":
            mask = _create_mediapipe_segmentation(bgr, alpha)
        else:
            raise GarmentPreparationError(f"Unknown segmentation method: {method}")
        
        # Save mask
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        cv2.imwrite(output_path, mask)
        print(f"  ✓ Saved segmentation mask to: {output_path}")
        
        return mask
        
    except Exception as e:
        raise GarmentPreparationError(f"Failed to create segmentation mask: {str(e)}")


def _create_contour_based_segmentation(bgr: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """
    Create segmentation using OpenCV contour analysis and heuristics.
    
    Segments the jersey into:
    - Body (torso area)
    - Sleeves (left and right)
    - Collar/neckline
    
    Returns:
        Segmentation mask with different values for different parts
    """
    print("  - Using contour-based segmentation...")
    
    height, width = alpha.shape
    
    # Create binary mask from alpha channel
    _, binary = cv2.threshold(alpha, 127, 255, cv2.THRESH_BINARY)
    
    # Find contours
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    if not contours:
        raise GarmentPreparationError("No garment found in image")
    
    # Get largest contour (main garment)
    main_contour = max(contours, key=cv2.contourArea)
    
    # Create segmentation mask
    mask = np.zeros((height, width, 3), dtype=np.uint8)
    
    # Fill main garment area with base color
    cv2.drawContours(mask, [main_contour], -1, (100, 100, 100), -1)
    
    # Get bounding box for heuristic analysis
    x, y, w, h = cv2.boundingRect(main_contour)
    
    # Heuristic segmentation based on garment structure
    # Top 20% = collar/neckline area (red)
    collar_region = mask[y:y + int(h * 0.2), x:x + w]
    collar_region[collar_region[:, :, 0] > 0] = [0, 0, 255]  # Red for collar
    
    # Middle 60% = body/torso (green)
    body_region = mask[y + int(h * 0.2):y + int(h * 0.8), x:x + w]
    body_region[body_region[:, :, 0] > 0] = [0, 255, 0]  # Green for body
    
    # Bottom 20% = hem (blue)
    hem_region = mask[y + int(h * 0.8):y + h, x:x + w]
    hem_region[hem_region[:, :, 0] > 0] = [255, 0, 0]  # Blue for hem
    
    # Detect sleeves using width analysis
    # Left and right edges (30% width each) likely contain sleeves
    left_sleeve_region = mask[:, x:x + int(w * 0.3)]
    left_sleeve_region[(left_sleeve_region > 0).any(axis=2)] = [255, 255, 0]  # Yellow for left sleeve
    
    right_sleeve_region = mask[:, x + int(w * 0.7):x + w]
    right_sleeve_region[(right_sleeve_region > 0).any(axis=2)] = [0, 255, 255]  # Cyan for right sleeve
    
    return mask


def _create_mediapipe_segmentation(bgr: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """
    Create segmentation using MediaPipe (fallback to contour if not available).
    
    Returns:
        Segmentation mask
    """
    print("  - Attempting MediaPipe segmentation...")
    
    try:
        import mediapipe as mp
        
        # MediaPipe doesn't directly segment garments, so we'll use image segmentation
        # and combine with our garment mask
        mp_image_segmenter = mp.tasks.vision.ImageSegmenter
        
        # For now, fall back to contour-based method as MediaPipe is more suited
        # for human pose/body segmentation rather than garment parts
        print("  - MediaPipe not ideal for garment segmentation, using contour method...")
        return _create_contour_based_segmentation(bgr, alpha)
        
    except ImportError:
        print("  - MediaPipe not available, falling back to contour method...")
        return _create_contour_based_segmentation(bgr, alpha)


def extract_dominant_color(
    image_array: np.ndarray,
    n_colors: int = 5
) -> Dict[str, any]:
    """
    Compute dominant RGB values and detect gradient direction for prompt conditioning.
    
    Args:
        image_array: Input image as numpy array (RGBA)
        n_colors: Number of dominant colors to extract
    
    Returns:
        Dictionary containing:
        - dominant_colors: List of RGB tuples
        - color_percentages: Percentage of each color
        - gradient_direction: Detected gradient direction ('horizontal', 'vertical', 'none')
        - gradient_strength: Strength of gradient (0-1)
    """
    print(f"[3/4] Extracting dominant colors and gradient analysis...")
    
    try:
        # Extract RGB and alpha channels
        if image_array.shape[2] == 4:
            rgb = image_array[:, :, :3]
            alpha = image_array[:, :, 3]
        else:
            rgb = image_array
            alpha = np.ones(image_array.shape[:2], dtype=np.uint8) * 255
        
        # Get only pixels that are part of the garment (non-transparent)
        mask = alpha > 127
        garment_pixels = rgb[mask]
        
        if len(garment_pixels) == 0:
            raise GarmentPreparationError("No visible garment pixels found")
        
        # Extract dominant colors using k-means clustering
        if KMeans is not None:
            print(f"  - Extracting {n_colors} dominant colors using k-means...")
            
            # Reshape pixels for clustering
            pixels = garment_pixels.reshape(-1, 3)
            
            # Perform k-means clustering
            kmeans = KMeans(n_clusters=n_colors, random_state=42, n_init=10)
            kmeans.fit(pixels)
            
            # Get cluster centers (dominant colors) and labels
            colors = kmeans.cluster_centers_.astype(int)
            labels = kmeans.labels_
            
            # Calculate percentage of each color
            unique, counts = np.unique(labels, return_counts=True)
            percentages = (counts / len(labels) * 100).tolist()
            
            # Sort by percentage
            sorted_indices = np.argsort(percentages)[::-1]
            dominant_colors = [tuple(colors[i].tolist()) for i in sorted_indices]
            color_percentages = [percentages[i] for i in sorted_indices]
        else:
            print("  - Using simple color extraction (scikit-learn not available)...")
            # Simple method: get mean color
            mean_color = np.mean(garment_pixels, axis=0).astype(int)
            dominant_colors = [tuple(mean_color.tolist())]
            color_percentages = [100.0]
        
        # Analyze gradient
        print("  - Analyzing gradient direction...")
        gradient_info = _analyze_gradient(rgb, alpha)
        
        result = {
            'dominant_colors': dominant_colors,
            'color_percentages': color_percentages,
            'gradient_direction': gradient_info['direction'],
            'gradient_strength': gradient_info['strength']
        }
        
        print(f"  ✓ Dominant color: RGB{dominant_colors[0]} ({color_percentages[0]:.1f}%)")
        print(f"  ✓ Gradient: {gradient_info['direction']} (strength: {gradient_info['strength']:.2f})")
        
        return result
        
    except Exception as e:
        raise GarmentPreparationError(f"Failed to extract dominant color: {str(e)}")


def _analyze_gradient(rgb: np.ndarray, alpha: np.ndarray) -> Dict[str, any]:
    """
    Analyze image for gradient direction and strength.
    
    Returns:
        Dictionary with 'direction' and 'strength' keys
    """
    # Create mask for valid pixels
    mask = alpha > 127
    
    # Calculate gradients
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    
    # Sobel gradients
    grad_x = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=5)
    grad_y = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=5)
    
    # Apply mask to gradients
    grad_x[~mask] = 0
    grad_y[~mask] = 0
    
    # Calculate gradient magnitude
    magnitude = np.sqrt(grad_x**2 + grad_y**2)
    
    # Calculate average gradient strength
    strength = np.mean(magnitude[mask]) / 255.0 if mask.any() else 0
    
    # Determine dominant direction
    total_grad_x = np.sum(np.abs(grad_x[mask])) if mask.any() else 0
    total_grad_y = np.sum(np.abs(grad_y[mask])) if mask.any() else 0
    
    if total_grad_x > total_grad_y * 1.5:
        direction = 'horizontal'
    elif total_grad_y > total_grad_x * 1.5:
        direction = 'vertical'
    else:
        direction = 'none' if strength < 0.1 else 'diagonal'
    
    return {
        'direction': direction,
        'strength': float(strength)
    }


def check_pattern_complexity(
    image_array: np.ndarray
) -> Dict[str, any]:
    """
    Detect patterns, reflective elements, and estimate complexity for metadata.
    
    Args:
        image_array: Input image as numpy array (RGBA)
    
    Returns:
        Dictionary containing:
        - has_pattern: Boolean indicating if pattern detected
        - pattern_complexity: Complexity score (0-1)
        - has_reflective_elements: Boolean
        - texture_score: Texture complexity (0-1)
        - edge_density: Density of edges (0-1)
    """
    print(f"[4/4] Checking pattern complexity and texture analysis...")
    
    try:
        # Extract RGB and alpha
        if image_array.shape[2] == 4:
            rgb = image_array[:, :, :3]
            alpha = image_array[:, :, 3]
        else:
            rgb = image_array
            alpha = np.ones(image_array.shape[:2], dtype=np.uint8) * 255
        
        # Convert to grayscale
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        mask = alpha > 127
        
        # Detect edges using Canny
        print("  - Detecting edges and patterns...")
        edges = cv2.Canny(gray, 50, 150)
        edges[~mask] = 0
        
        # Calculate edge density
        edge_density = float(np.sum(edges > 0) / np.sum(mask)) if mask.any() else 0
        
        # Calculate texture complexity using standard deviation of Local Binary Pattern
        texture_score = _calculate_texture_complexity(gray, mask)
        
        # Detect patterns using frequency analysis
        print("  - Analyzing frequency patterns...")
        has_pattern, pattern_complexity = _detect_patterns(gray, mask)
        
        # Detect reflective elements (high intensity variations)
        has_reflective = _detect_reflective_elements(rgb, mask)
        
        result = {
            'has_pattern': has_pattern,
            'pattern_complexity': float(pattern_complexity),
            'has_reflective_elements': has_reflective,
            'texture_score': float(texture_score),
            'edge_density': float(edge_density)
        }
        
        print(f"  ✓ Pattern detected: {has_pattern} (complexity: {pattern_complexity:.2f})")
        print(f"  ✓ Texture score: {texture_score:.2f}")
        print(f"  ✓ Reflective elements: {has_reflective}")
        
        return result
        
    except Exception as e:
        raise GarmentPreparationError(f"Failed to check pattern complexity: {str(e)}")


def _calculate_texture_complexity(gray: np.ndarray, mask: np.ndarray) -> float:
    """
    Calculate texture complexity using local standard deviation.
    """
    # Calculate local standard deviation using a sliding window
    kernel_size = 15
    
    # Use Laplacian variance as a measure of texture
    laplacian = cv2.Laplacian(gray, cv2.CV_64F)
    laplacian[~mask] = 0
    
    variance = np.var(laplacian[mask]) if mask.any() else 0
    
    # Normalize to 0-1 range (empirically determined scale)
    texture_score = min(variance / 1000.0, 1.0)
    
    return texture_score


def _detect_patterns(gray: np.ndarray, mask: np.ndarray) -> Tuple[bool, float]:
    """
    Detect repeating patterns using frequency analysis.
    """
    # Apply FFT to detect repeating patterns
    masked_gray = gray.copy()
    masked_gray[~mask] = 0
    
    # Calculate FFT
    f_transform = np.fft.fft2(masked_gray)
    f_shift = np.fft.fftshift(f_transform)
    magnitude = np.abs(f_shift)
    
    # Remove DC component
    h, w = magnitude.shape
    magnitude[h//2-5:h//2+5, w//2-5:w//2+5] = 0
    
    # Check for peaks in frequency domain (indicating patterns)
    threshold = np.mean(magnitude) + 2 * np.std(magnitude)
    peaks = magnitude > threshold
    peak_count = np.sum(peaks)
    
    # Determine if pattern exists based on peak count
    has_pattern = peak_count > 10
    
    # Complexity based on number and distribution of peaks
    pattern_complexity = min(peak_count / 100.0, 1.0)
    
    return has_pattern, pattern_complexity


def _detect_reflective_elements(rgb: np.ndarray, mask: np.ndarray) -> bool:
    """
    Detect reflective or shiny elements based on intensity variations.
    """
    # Convert to HSV to analyze value (brightness) channel
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    value_channel = hsv[:, :, 2]
    
    # Get values only from garment area
    garment_values = value_channel[mask]
    
    if len(garment_values) == 0:
        return False
    
    # Check for high intensity pixels (potential reflections)
    high_intensity_ratio = np.sum(garment_values > 200) / len(garment_values)
    
    # Check for high variance (characteristic of reflective surfaces)
    intensity_variance = np.var(garment_values)
    
    # Reflective if high intensity ratio or high variance
    has_reflective = high_intensity_ratio > 0.1 or intensity_variance > 2000
    
    return bool(has_reflective)


def analyze_garment_features(
    image_array: np.ndarray,
    segmentation_mask: np.ndarray
) -> Dict[str, any]:
    """
    Analyze garment features like sleeve type, neckline, and fit profile.
    
    Args:
        image_array: Input image as numpy array (RGBA)
        segmentation_mask: Segmentation mask
    
    Returns:
        Dictionary with garment features
    """
    print("  - Analyzing garment features (sleeve type, neckline, fit)...")
    
    try:
        if image_array.shape[2] == 4:
            alpha = image_array[:, :, 3]
        else:
            alpha = np.ones(image_array.shape[:2], dtype=np.uint8) * 255
        
        # Get garment dimensions
        mask = alpha > 127
        rows, cols = np.where(mask)
        
        if len(rows) == 0:
            raise GarmentPreparationError("No garment pixels found")
        
        height = rows.max() - rows.min()
        width = cols.max() - cols.min()
        
        # Calculate aspect ratio
        aspect_ratio = width / height if height > 0 else 0
        
        # Estimate sleeve type based on width-to-height ratio
        if aspect_ratio > 1.3:
            sleeve_type = "long_sleeve"
        elif aspect_ratio > 0.9:
            sleeve_type = "short_sleeve"
        else:
            sleeve_type = "sleeveless"
        
        # Estimate neckline (based on top region analysis)
        top_region = mask[:height//4, :]
        top_width = np.sum(top_region.any(axis=0))
        top_width_ratio = top_width / width if width > 0 else 0
        
        if top_width_ratio < 0.4:
            neckline = "v_neck"
        elif top_width_ratio < 0.6:
            neckline = "crew_neck"
        else:
            neckline = "high_neck"
        
        # Estimate fit based on coverage
        coverage = np.sum(mask) / (mask.shape[0] * mask.shape[1])
        
        if coverage > 0.5:
            fit_profile = "loose"
        elif coverage > 0.3:
            fit_profile = "regular"
        else:
            fit_profile = "fitted"
        
        return {
            'sleeve_type': sleeve_type,
            'neckline': neckline,
            'fit_profile': fit_profile,
            'aspect_ratio': float(aspect_ratio),
            'coverage': float(coverage)
        }
        
    except Exception as e:
        print(f"  Warning: Could not analyze all garment features: {str(e)}")
        return {
            'sleeve_type': 'unknown',
            'neckline': 'unknown',
            'fit_profile': 'unknown',
            'aspect_ratio': 0.0,
            'coverage': 0.0
        }


def create_jersey_metadata(
    input_path: str,
    output_path: str = "assets/jersey_metadata.json",
    color_info: Dict = None,
    pattern_info: Dict = None,
    garment_features: Dict = None
) -> Dict:
    """
    Create and persist comprehensive jersey metadata.
    
    Args:
        input_path: Path to original input image
        output_path: Path to save metadata JSON
        color_info: Color analysis results
        pattern_info: Pattern complexity results
        garment_features: Garment feature analysis results
    
    Returns:
        Complete metadata dictionary
    """
    metadata = {
        'source_image': input_path,
        'processing_date': __import__('datetime').datetime.now().isoformat(),
        'color_analysis': color_info or {},
        'pattern_analysis': pattern_info or {},
        'garment_features': garment_features or {},
        'output_files': {
            'full_asset': 'assets/jersey_control_full.png',
            'segmentation_mask': 'assets/jersey_control_segmented.png',
            'metadata': output_path
        }
    }
    
    # Ensure output directory exists
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # Save metadata
    with open(output_path, 'w') as f:
        json.dump(metadata, indent=2, fp=f)
    
    print(f"\n✓ Metadata saved to: {output_path}")
    
    return metadata


def validate_outputs(
    expected_files: List[str] = None
) -> bool:
    """
    Validate that all expected output files exist.
    
    Args:
        expected_files: List of expected output file paths
    
    Returns:
        True if all files exist, False otherwise
    """
    if expected_files is None:
        expected_files = [
            'assets/jersey_control_full.png',
            'assets/jersey_control_segmented.png',
            'assets/jersey_metadata.json'
        ]
    
    print("\n" + "="*60)
    print("VALIDATION REPORT")
    print("="*60)
    
    all_exist = True
    for filepath in expected_files:
        exists = os.path.exists(filepath)
        status = "✓" if exists else "✗"
        print(f"{status} {filepath}")
        all_exist = all_exist and exists
        
        if exists:
            size = os.path.getsize(filepath)
            print(f"    Size: {size:,} bytes")
    
    print("="*60)
    
    if all_exist:
        print("✓ All output files validated successfully!")
    else:
        print("✗ Some output files are missing!")
    
    return all_exist


def process_jersey(
    input_path: str,
    output_dir: str = "assets",
    segmentation_method: str = "contour",
    n_colors: int = 5,
    validate: bool = True
) -> Dict:
    """
    Complete pipeline to process jersey asset.
    
    Args:
        input_path: Path to input jersey image
        output_dir: Directory for output files
        segmentation_method: Method for segmentation ('contour' or 'mediapipe')
        n_colors: Number of dominant colors to extract
        validate: Whether to validate outputs
    
    Returns:
        Complete metadata dictionary
    """
    print("\n" + "="*60)
    print("JERSEY ASSET PREPARATION PIPELINE")
    print("="*60)
    print(f"Input: {input_path}")
    print(f"Output directory: {output_dir}")
    print(f"Segmentation method: {segmentation_method}")
    print("="*60 + "\n")
    
    # Check GPU availability
    gpu_status = check_gpu_availability()
    if any(gpu_status.values()):
        print("GPU detected:")
        for backend, available in gpu_status.items():
            if available:
                print(f"  ✓ {backend}")
    else:
        print("No GPU detected - using CPU")
    print()
    
    try:
        # Step 1: Prepare jersey asset (background removal, normalization)
        full_asset_path = os.path.join(output_dir, "jersey_control_full.png")
        image_array = prepare_jersey_asset(input_path, full_asset_path)
        
        # Step 2: Create segmentation mask
        segmentation_path = os.path.join(output_dir, "jersey_control_segmented.png")
        segmentation_mask = create_jersey_segmentation_mask(
            image_array, 
            segmentation_path, 
            method=segmentation_method
        )
        
        # Step 3: Extract dominant colors and gradient
        color_info = extract_dominant_color(image_array, n_colors=n_colors)
        
        # Step 4: Check pattern complexity
        pattern_info = check_pattern_complexity(image_array)
        
        # Analyze garment features
        garment_features = analyze_garment_features(image_array, segmentation_mask)
        
        # Create and save metadata
        metadata_path = os.path.join(output_dir, "jersey_metadata.json")
        metadata = create_jersey_metadata(
            input_path,
            metadata_path,
            color_info,
            pattern_info,
            garment_features
        )
        
        # Validate outputs
        if validate:
            expected_files = [
                full_asset_path,
                segmentation_path,
                metadata_path
            ]
            validate_outputs(expected_files)
        
        print("\n" + "="*60)
        print("✓ PIPELINE COMPLETED SUCCESSFULLY")
        print("="*60 + "\n")
        
        return metadata
        
    except GarmentPreparationError as e:
        print(f"\n✗ ERROR: {str(e)}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"\n✗ UNEXPECTED ERROR: {str(e)}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)


def main():
    """Main CLI entry point"""
    parser = argparse.ArgumentParser(
        description='Prepare jersey assets for downstream pipelines',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Basic usage
  python garment_preparation.py input_jersey.jpg
  
  # Specify output directory
  python garment_preparation.py input_jersey.jpg --output-dir ./my_assets
  
  # Use MediaPipe segmentation
  python garment_preparation.py input_jersey.jpg --segmentation-method mediapipe
  
  # Extract more colors
  python garment_preparation.py input_jersey.jpg --n-colors 10
  
  # Skip validation
  python garment_preparation.py input_jersey.jpg --no-validate
        """
    )
    
    parser.add_argument(
        'input_path',
        help='Path to input jersey image'
    )
    parser.add_argument(
        '--output-dir',
        default='assets',
        help='Output directory for processed assets (default: assets)'
    )
    parser.add_argument(
        '--segmentation-method',
        choices=['contour', 'mediapipe'],
        default='contour',
        help='Segmentation method (default: contour)'
    )
    parser.add_argument(
        '--n-colors',
        type=int,
        default=5,
        help='Number of dominant colors to extract (default: 5)'
    )
    parser.add_argument(
        '--no-validate',
        action='store_true',
        help='Skip output validation'
    )
    
    args = parser.parse_args()
    
    # Process jersey
    process_jersey(
        input_path=args.input_path,
        output_dir=args.output_dir,
        segmentation_method=args.segmentation_method,
        n_colors=args.n_colors,
        validate=not args.no_validate
    )


# Add missing import at the top
import io


if __name__ == '__main__':
    main()
