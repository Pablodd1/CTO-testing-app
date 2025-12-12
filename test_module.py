#!/usr/bin/env python3
"""
Test script to validate the garment_preparation module structure.
This script checks that all required functions and classes are properly defined.
"""

import sys
import inspect


def test_module_import():
    """Test that the module can be imported"""
    try:
        import garment_preparation
        print("✓ Module imported successfully")
        return True
    except ImportError as e:
        print(f"✗ Failed to import module: {e}")
        return False


def test_required_functions():
    """Test that all required functions exist"""
    import garment_preparation
    
    required_functions = [
        'prepare_jersey_asset',
        'create_jersey_segmentation_mask',
        'extract_dominant_color',
        'check_pattern_complexity',
        'create_jersey_metadata',
        'validate_outputs',
        'process_jersey',
        'check_gpu_availability',
        'analyze_garment_features'
    ]
    
    all_present = True
    for func_name in required_functions:
        if hasattr(garment_preparation, func_name):
            func = getattr(garment_preparation, func_name)
            if callable(func):
                print(f"✓ Function '{func_name}' exists")
            else:
                print(f"✗ '{func_name}' is not callable")
                all_present = False
        else:
            print(f"✗ Function '{func_name}' not found")
            all_present = False
    
    return all_present


def test_exception_class():
    """Test that custom exception exists"""
    import garment_preparation
    
    if hasattr(garment_preparation, 'GarmentPreparationError'):
        print("✓ GarmentPreparationError exception class exists")
        return True
    else:
        print("✗ GarmentPreparationError exception class not found")
        return False


def test_function_signatures():
    """Test that key functions have correct signatures"""
    import garment_preparation
    
    tests = []
    
    # Test prepare_jersey_asset signature
    sig = inspect.signature(garment_preparation.prepare_jersey_asset)
    params = list(sig.parameters.keys())
    expected_params = ['input_path', 'output_path', 'target_size', 'background_color']
    if all(p in params for p in ['input_path', 'output_path']):
        print("✓ prepare_jersey_asset has correct parameters")
        tests.append(True)
    else:
        print(f"✗ prepare_jersey_asset parameters incorrect: {params}")
        tests.append(False)
    
    # Test extract_dominant_color signature
    sig = inspect.signature(garment_preparation.extract_dominant_color)
    params = list(sig.parameters.keys())
    if 'image_array' in params:
        print("✓ extract_dominant_color has correct parameters")
        tests.append(True)
    else:
        print(f"✗ extract_dominant_color parameters incorrect: {params}")
        tests.append(False)
    
    # Test process_jersey signature
    sig = inspect.signature(garment_preparation.process_jersey)
    params = list(sig.parameters.keys())
    if 'input_path' in params:
        print("✓ process_jersey has correct parameters")
        tests.append(True)
    else:
        print(f"✗ process_jersey parameters incorrect: {params}")
        tests.append(False)
    
    return all(tests)


def test_cli_support():
    """Test that CLI is properly configured"""
    import garment_preparation
    
    if hasattr(garment_preparation, 'main'):
        print("✓ CLI main() function exists")
        return True
    else:
        print("✗ CLI main() function not found")
        return False


def main():
    """Run all tests"""
    print("="*60)
    print("GARMENT PREPARATION MODULE STRUCTURE TEST")
    print("="*60)
    print()
    
    tests = [
        ("Module Import", test_module_import),
        ("Required Functions", test_required_functions),
        ("Exception Class", test_exception_class),
        ("Function Signatures", test_function_signatures),
        ("CLI Support", test_cli_support)
    ]
    
    results = []
    for test_name, test_func in tests:
        print(f"\n{test_name}:")
        print("-" * 40)
        result = test_func()
        results.append(result)
    
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    passed = sum(results)
    total = len(results)
    
    for i, (test_name, _) in enumerate(tests):
        status = "✓ PASS" if results[i] else "✗ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n✓ All tests passed! Module structure is correct.")
        return 0
    else:
        print(f"\n✗ {total - passed} test(s) failed.")
        return 1


if __name__ == '__main__':
    sys.exit(main())
