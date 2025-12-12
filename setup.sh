#!/bin/bash
# Setup script for garment preparation module

set -e

echo "=========================================="
echo "Garment Preparation Module - Setup"
echo "=========================================="
echo ""

# Check Python version
echo "Checking Python version..."
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "Python version: $python_version"

# Check if pip is available
if ! command -v pip3 &> /dev/null; then
    echo "Error: pip3 not found. Please install pip3 first."
    exit 1
fi

echo "✓ pip3 found"
echo ""

# Create virtual environment (optional but recommended)
read -p "Create virtual environment? (recommended) [y/N]: " create_venv
if [[ $create_venv =~ ^[Yy]$ ]]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    
    echo "Activating virtual environment..."
    source venv/bin/activate
    
    echo "✓ Virtual environment created and activated"
    echo ""
fi

# Install dependencies
echo "Installing required dependencies..."
pip3 install -r requirements.txt

echo ""
echo "✓ Required dependencies installed"
echo ""

# Ask about optional dependencies
read -p "Install MediaPipe for advanced segmentation? [y/N]: " install_mediapipe
if [[ $install_mediapipe =~ ^[Yy]$ ]]; then
    echo "Installing MediaPipe..."
    pip3 install mediapipe
    echo "✓ MediaPipe installed"
fi

echo ""
read -p "Install PyTorch for GPU acceleration? [y/N]: " install_torch
if [[ $install_torch =~ ^[Yy]$ ]]; then
    echo "Installing PyTorch..."
    pip3 install torch torchvision
    echo "✓ PyTorch installed"
fi

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "To test the installation, run:"
echo "  python3 test_module.py"
echo ""
echo "To see usage examples, run:"
echo "  python3 example_usage.py"
echo ""
echo "To process a jersey image, run:"
echo "  python3 garment_preparation.py path/to/jersey.jpg"
echo ""
echo "For help, run:"
echo "  python3 garment_preparation.py --help"
echo ""

if [[ $create_venv =~ ^[Yy]$ ]]; then
    echo "Note: Virtual environment is activated."
    echo "To deactivate, run: deactivate"
    echo "To activate again: source venv/bin/activate"
    echo ""
fi
