#!/usr/bin/env python3
"""
Structure verification script that checks file existence and content
without requiring external dependencies.
"""

import os
import sys


def check_file_exists(filepath, description):
    """Check if a file exists and report"""
    exists = os.path.exists(filepath)
    size = os.path.getsize(filepath) if exists else 0
    status = "✓" if exists else "✗"
    print(f"{status} {description}")
    if exists:
        print(f"    Path: {filepath}")
        print(f"    Size: {size:,} bytes")
    return exists


def check_directory_exists(dirpath, description):
    """Check if a directory exists and report"""
    exists = os.path.isdir(dirpath)
    status = "✓" if exists else "✗"
    print(f"{status} {description}")
    if exists:
        print(f"    Path: {dirpath}")
        contents = os.listdir(dirpath)
        print(f"    Contents: {len(contents)} items")
    return exists


def check_function_in_file(filepath, function_name):
    """Check if a function is defined in a file"""
    try:
        with open(filepath, 'r') as f:
            content = f.read()
            return f"def {function_name}(" in content
    except:
        return False


def main():
    """Run all verification checks"""
    print("="*60)
    print("GARMENT ASSET PREPARATION - STRUCTURE VERIFICATION")
    print("="*60)
    print()
    
    results = []
    
    # Check main module
    print("MAIN MODULE:")
    print("-"*60)
    module_exists = check_file_exists(
        "garment_preparation.py",
        "Main module (garment_preparation.py)"
    )
    results.append(module_exists)
    
    if module_exists:
        print("\n  Required functions:")
        functions = [
            'prepare_jersey_asset',
            'create_jersey_segmentation_mask',
            'extract_dominant_color',
            'check_pattern_complexity',
            'analyze_garment_features',
            'create_jersey_metadata',
            'validate_outputs',
            'process_jersey',
            'check_gpu_availability'
        ]
        
        for func in functions:
            found = check_function_in_file('garment_preparation.py', func)
            status = "✓" if found else "✗"
            print(f"    {status} {func}()")
            results.append(found)
    
    # Check assets directory
    print("\n\nASSETS DIRECTORY:")
    print("-"*60)
    assets_exists = check_directory_exists("assets", "Assets directory")
    results.append(assets_exists)
    
    if assets_exists:
        assets_readme = check_file_exists(
            "assets/README.md",
            "Assets documentation"
        )
        results.append(assets_readme)
    
    # Check documentation
    print("\n\nDOCUMENTATION:")
    print("-"*60)
    docs = [
        ("README.md", "Main documentation"),
        ("QUICKSTART.md", "Quick start guide"),
        ("IMPLEMENTATION.md", "Implementation details"),
        ("PROJECT_SUMMARY.md", "Project summary")
    ]
    
    for filepath, description in docs:
        results.append(check_file_exists(filepath, description))
        print()
    
    # Check support files
    print("\nSUPPORT FILES:")
    print("-"*60)
    support_files = [
        ("requirements.txt", "Python dependencies"),
        ("setup.sh", "Setup script"),
        (".gitignore", "Git ignore file")
    ]
    
    for filepath, description in support_files:
        results.append(check_file_exists(filepath, description))
        print()
    
    # Check examples and tests
    print("\nEXAMPLES & TESTS:")
    print("-"*60)
    examples = [
        ("example_usage.py", "Usage examples"),
        ("test_module.py", "Module structure tests"),
        ("garment_preparation_demo.ipynb", "Jupyter notebook")
    ]
    
    for filepath, description in examples:
        results.append(check_file_exists(filepath, description))
        print()
    
    # Summary
    print("\n" + "="*60)
    print("VERIFICATION SUMMARY")
    print("="*60)
    
    passed = sum(results)
    total = len(results)
    percentage = (passed / total * 100) if total > 0 else 0
    
    print(f"\nPassed: {passed}/{total} checks ({percentage:.1f}%)")
    
    if passed == total:
        print("\n✓ ALL CHECKS PASSED!")
        print("\nThe garment asset preparation pipeline is complete and ready.")
        print("\nNext steps:")
        print("  1. Install dependencies: ./setup.sh")
        print("  2. Process a jersey: python garment_preparation.py input.jpg")
        print("  3. Check outputs: ls -l assets/")
        return 0
    else:
        print(f"\n✗ {total - passed} check(s) failed.")
        print("\nPlease review the failed checks above.")
        return 1


if __name__ == '__main__':
    sys.exit(main())
