#!/usr/bin/env python3
"""
Example usage script for Tres Pinas Avatar Generator

This script demonstrates various ways to use the avatar generator,
from basic single generation to batch processing.
"""

from avatar_generation import TresPinasAvatarGenerator


def example_basic():
    """Basic single avatar generation"""
    print("Example 1: Basic Avatar Generation")
    print("-" * 60)
    
    generator = TresPinasAvatarGenerator(device="cuda", dtype="fp16")
    
    avatar = generator.generate_avatar(
        skin_tone="medium",
        body_shape="athletic",
        hair_color="brown",
        hair_style="short",
        age="30s"
    )
    
    avatar.save("avatar_basic.png")
    print("Saved: avatar_basic.png\n")


def example_batch():
    """Batch generation with multiple variations"""
    print("Example 2: Batch Avatar Generation")
    print("-" * 60)
    
    generator = TresPinasAvatarGenerator(device="cuda", dtype="fp16")
    
    variations = [
        {
            "skin_tone": "light",
            "body_shape": "lean",
            "hair_color": "blonde",
            "hair_style": "short",
            "age": "20s"
        },
        {
            "skin_tone": "dark",
            "body_shape": "muscular",
            "hair_color": "black",
            "hair_style": "bald",
            "age": "40s"
        },
        {
            "skin_tone": "tan",
            "body_shape": "athletic",
            "hair_color": "brown",
            "hair_style": "long",
            "age": "30s"
        },
        {
            "skin_tone": "medium",
            "body_shape": "average",
            "hair_color": "red",
            "hair_style": "curly",
            "age": "30s"
        }
    ]
    
    avatars = generator.generate_batch(variations, seed_start=42)
    
    for i, avatar in enumerate(avatars):
        filename = f"avatar_batch_{i}.png"
        avatar.save(filename)
        print(f"Saved: {filename}")
    
    print()


def example_custom_params():
    """Custom generation parameters for fine control"""
    print("Example 3: Custom Parameters")
    print("-" * 60)
    
    generator = TresPinasAvatarGenerator(device="cuda", dtype="fp16")
    
    avatar = generator.generate_avatar(
        skin_tone="tan",
        body_shape="athletic",
        hair_color="black",
        hair_style="short",
        age="35",
        additional_details="confident smile, outdoor lighting",
        ip_adapter_scale=0.8,  # Stronger jersey control
        num_inference_steps=50,  # Higher quality
        guidance_scale=8.0,  # Stronger prompt adherence
        seed=12345  # Reproducible
    )
    
    avatar.save("avatar_custom.png")
    print("Saved: avatar_custom.png with custom parameters\n")


def example_dry_run():
    """Test prompt construction without GPU"""
    print("Example 4: Dry Run (No GPU Required)")
    print("-" * 60)
    
    generator = TresPinasAvatarGenerator(dry_run=True)
    
    positive, negative = generator.build_prompt(
        skin_tone="medium",
        body_shape="athletic",
        hair_color="brown",
        hair_style="short",
        age="30s"
    )
    
    print("Positive Prompt:")
    print(positive)
    print("\nNegative Prompt:")
    print(negative)
    print("\nPipeline Info:")
    for key, value in generator.get_pipeline_info().items():
        print(f"  {key}: {value}")
    print()


def main():
    """Run all examples"""
    print("=" * 60)
    print("Tres Pinas Avatar Generator - Examples")
    print("=" * 60)
    print()
    
    import sys
    
    if len(sys.argv) > 1:
        example = sys.argv[1]
        
        if example == "basic":
            example_basic()
        elif example == "batch":
            example_batch()
        elif example == "custom":
            example_custom_params()
        elif example == "dry-run":
            example_dry_run()
        else:
            print(f"Unknown example: {example}")
            print("Available examples: basic, batch, custom, dry-run")
            sys.exit(1)
    else:
        # Run dry-run by default (doesn't require GPU/assets)
        print("Running dry-run example (use 'python example_usage.py <name>' for others)\n")
        example_dry_run()
        
        print("\nTo run other examples:")
        print("  python example_usage.py basic     - Generate single avatar")
        print("  python example_usage.py batch     - Generate multiple avatars")
        print("  python example_usage.py custom    - Use custom parameters")
        print("  python example_usage.py dry-run   - Test prompts without GPU")


if __name__ == "__main__":
    main()
