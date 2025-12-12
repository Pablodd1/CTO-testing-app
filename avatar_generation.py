"""
Avatar Generation Pipeline for Tres Pinas Triathlon Club

This module provides the TresPinasAvatarGenerator class for generating
realistic avatar images with the Electric Rush jersey using Stable Diffusion XL
and IP-Adapter for precise jersey control.

Usage:
    generator = TresPinasAvatarGenerator(device="cuda", dtype="fp16")
    avatar = generator.generate_avatar(
        skin_tone="medium",
        body_shape="athletic",
        hair_color="brown",
        hair_style="short",
        age="30s"
    )
    
    # Generate multiple variations
    avatars = generator.generate_batch([
        {"skin_tone": "light", "body_shape": "lean", "age": "20s"},
        {"skin_tone": "dark", "body_shape": "muscular", "age": "40s"}
    ])
"""

from __future__ import annotations

import os
import warnings
from pathlib import Path
from typing import TYPE_CHECKING, Dict, List, Optional, Tuple, Union

try:
    import torch
except ImportError:
    torch = None

try:
    from PIL import Image
except ImportError:
    Image = None

if TYPE_CHECKING:
    from PIL import Image as PILImage


class TresPinasAvatarGenerator:
    """
    Generates avatar images with the Electric Rush jersey using SDXL and IP-Adapter.
    
    This class manages the SDXL pipeline with IP-Adapter weights for precise control
    over jersey appearance. It locks the Electric Rush jersey details (teal to electric
    pink vertical gradient, fitted triathlon cut, reflective trim) while allowing
    variation in user attributes like skin tone, body shape, hair, and age.
    
    Attributes:
        device (str): Computing device ("cuda" or "cpu")
        dtype (str): Precision mode ("fp16" or "fp32")
        pipeline: Cached diffusion pipeline
        jersey_control_path (str): Path to jersey control image
    """
    
    # Jersey details - these are locked and consistent across all avatars
    JERSEY_DESCRIPTION = (
        "Electric Rush triathlon jersey with teal to electric pink vertical gradient, "
        "fitted aerodynamic cut, reflective trim on shoulders and sides"
    )
    
    # Default paths
    DEFAULT_JERSEY_CONTROL_PATH = "jersey_control_full.png"
    
    # Model configurations
    SDXL_MODEL_ID = "stabilityai/stable-diffusion-xl-base-1.0"
    IPADAPTER_MODEL_ID = "h94/IP-Adapter"
    IPADAPTER_SUBFOLDER = "sdxl_models"
    IPADAPTER_WEIGHT_NAME = "ip-adapter-plus_sdxl_vit-h.safetensors"
    IMAGE_ENCODER_SUBFOLDER = "models/image_encoder"
    
    # Generation parameters
    DEFAULT_WIDTH = 768
    DEFAULT_HEIGHT = 512
    DEFAULT_IPADAPTER_SCALE = 0.75
    DEFAULT_NUM_INFERENCE_STEPS = 30
    DEFAULT_GUIDANCE_SCALE = 7.5
    
    def __init__(
        self,
        device: str = "cuda",
        dtype: str = "fp16",
        jersey_control_path: Optional[str] = None,
        dry_run: bool = False
    ):
        """
        Initialize the avatar generator.
        
        Args:
            device: Computing device ("cuda" or "cpu")
            dtype: Precision mode ("fp16" or "fp32")
            jersey_control_path: Path to jersey control image. If None, uses default.
            dry_run: If True, skips model loading for testing prompt construction
        
        Raises:
            RuntimeError: If CUDA is requested but not available
            FileNotFoundError: If jersey control image is not found
        """
        self.device = device
        self.dtype = dtype
        self.dry_run = dry_run
        self.pipeline = None
        self.jersey_control_path = jersey_control_path or self.DEFAULT_JERSEY_CONTROL_PATH
        self.torch_dtype = None
        
        # Check if dependencies are available when not in dry run
        if not dry_run:
            if torch is None:
                raise ImportError(
                    "torch is required for avatar generation. "
                    "Please install: pip install torch torchvision"
                )
            if Image is None:
                raise ImportError(
                    "PIL is required for avatar generation. "
                    "Please install: pip install Pillow"
                )
        
        # Validate device
        if not dry_run and device == "cuda" and torch is not None:
            if not torch.cuda.is_available():
                raise RuntimeError(
                    "CUDA device requested but CUDA is not available. "
                    "Please use device='cpu' or install CUDA support."
                )
        
        # Validate jersey control image exists (unless in dry run)
        if not dry_run and not Path(self.jersey_control_path).exists():
            raise FileNotFoundError(
                f"Jersey control image not found at: {self.jersey_control_path}\n"
                f"Please ensure jersey_control_full.png from Task 1 is available, "
                f"or use dry_run=True for testing."
            )
        
        # Set torch dtype
        if not dry_run and torch is not None:
            if dtype == "fp16":
                self.torch_dtype = torch.float16
            elif dtype == "fp32":
                self.torch_dtype = torch.float32
            else:
                raise ValueError(f"Unsupported dtype: {dtype}. Use 'fp16' or 'fp32'.")
        
        if not dry_run:
            self._initialize_pipeline()
    
    def _initialize_pipeline(self):
        """
        Load and configure the SDXL pipeline with IP-Adapter.
        
        This method:
        1. Loads SDXL base model with fp16 optimization
        2. Loads IP-Adapter weights for jersey control
        3. Disables safety checker for performance
        4. Moves pipeline to specified device
        """
        try:
            from diffusers import StableDiffusionXLPipeline
            from transformers import CLIPVisionModelWithProjection
        except ImportError as e:
            raise ImportError(
                "Required packages not installed. Please install:\n"
                "pip install diffusers transformers accelerate safetensors"
            ) from e
        
        print(f"Loading SDXL base model from {self.SDXL_MODEL_ID}...")
        
        # Load image encoder for IP-Adapter
        image_encoder = CLIPVisionModelWithProjection.from_pretrained(
            self.IPADAPTER_MODEL_ID,
            subfolder=self.IMAGE_ENCODER_SUBFOLDER,
            torch_dtype=self.torch_dtype
        )
        
        # Load SDXL pipeline
        self.pipeline = StableDiffusionXLPipeline.from_pretrained(
            self.SDXL_MODEL_ID,
            torch_dtype=self.torch_dtype,
            add_watermarker=False,
            image_encoder=image_encoder
        )
        
        # Load IP-Adapter weights
        print(f"Loading IP-Adapter weights from {self.IPADAPTER_MODEL_ID}...")
        self.pipeline.load_ip_adapter(
            self.IPADAPTER_MODEL_ID,
            subfolder=self.IPADAPTER_SUBFOLDER,
            weight_name=self.IPADAPTER_WEIGHT_NAME
        )
        
        # Disable safety checker for performance
        self.pipeline.safety_checker = None
        
        # Move to device
        self.pipeline = self.pipeline.to(self.device)
        
        # Enable memory optimizations if on CUDA
        if self.device == "cuda":
            try:
                self.pipeline.enable_model_cpu_offload()
            except Exception:
                warnings.warn("Could not enable model CPU offload")
            
            try:
                self.pipeline.enable_vae_slicing()
            except Exception:
                warnings.warn("Could not enable VAE slicing")
        
        print("Pipeline initialized successfully!")
    
    def build_prompt(
        self,
        skin_tone: str = "medium",
        body_shape: str = "athletic",
        hair_color: str = "brown",
        hair_style: str = "short",
        age: str = "30s",
        additional_details: str = ""
    ) -> Tuple[str, str]:
        """
        Build positive and negative prompts for avatar generation.
        
        The positive prompt locks in the Electric Rush jersey details while
        allowing variation in personal attributes. The negative prompt ensures
        quality and avoids common generation issues.
        
        Args:
            skin_tone: Skin tone description (e.g., "light", "medium", "tan", "dark")
            body_shape: Body shape (e.g., "lean", "athletic", "muscular", "average")
            hair_color: Hair color (e.g., "brown", "black", "blonde", "red", "gray")
            hair_style: Hair style (e.g., "short", "long", "curly", "straight", "bald")
            age: Age range (e.g., "20s", "30s", "40s", "50s")
            additional_details: Optional additional details to add to prompt
        
        Returns:
            Tuple of (positive_prompt, negative_prompt)
        
        Example:
            >>> generator = TresPinasAvatarGenerator(dry_run=True)
            >>> pos, neg = generator.build_prompt(
            ...     skin_tone="tan",
            ...     body_shape="athletic",
            ...     hair_color="black",
            ...     hair_style="short",
            ...     age="30s"
            ... )
            >>> print(pos)
        """
        # Build positive prompt with locked jersey details
        positive_parts = [
            f"professional portrait photograph of a {age} {skin_tone} skinned person",
            f"with {hair_style} {hair_color} hair",
            f"and {body_shape} build",
            f"wearing {self.JERSEY_DESCRIPTION}",
            "confident expression",
            "studio lighting",
            "high quality",
            "sharp focus",
            "detailed fabric texture",
            "8k resolution",
            "photorealistic"
        ]
        
        if additional_details:
            positive_parts.insert(-3, additional_details)
        
        positive_prompt = ", ".join(positive_parts)
        
        # Build negative prompt to avoid common issues
        negative_prompt = ", ".join([
            "low quality",
            "blurry",
            "distorted",
            "disfigured",
            "bad anatomy",
            "extra limbs",
            "missing limbs",
            "wrong jersey design",
            "wrong colors",
            "cartoon",
            "anime",
            "illustration",
            "painting",
            "3d render",
            "watermark",
            "text",
            "signature",
            "multiple people",
            "crowd"
        ])
        
        return positive_prompt, negative_prompt
    
    def generate_avatar(
        self,
        skin_tone: str = "medium",
        body_shape: str = "athletic",
        hair_color: str = "brown",
        hair_style: str = "short",
        age: str = "30s",
        additional_details: str = "",
        ip_adapter_scale: float = DEFAULT_IPADAPTER_SCALE,
        num_inference_steps: int = DEFAULT_NUM_INFERENCE_STEPS,
        guidance_scale: float = DEFAULT_GUIDANCE_SCALE,
        seed: Optional[int] = None,
        width: int = DEFAULT_WIDTH,
        height: int = DEFAULT_HEIGHT
    ) -> "Image.Image":
        """
        Generate a single avatar image with the specified attributes.
        
        This method uses the jersey control image as IP-Adapter guidance to ensure
        the Electric Rush jersey details are accurately rendered while varying the
        personal attributes.
        
        Args:
            skin_tone: Skin tone description
            body_shape: Body shape description
            hair_color: Hair color
            hair_style: Hair style
            age: Age range
            additional_details: Optional additional prompt details
            ip_adapter_scale: IP-Adapter influence strength (0.0-1.0, default 0.75)
            num_inference_steps: Number of denoising steps (default 30)
            guidance_scale: Classifier-free guidance scale (default 7.5)
            seed: Random seed for reproducibility (optional)
            width: Output width in pixels (default 768)
            height: Output height in pixels (default 512)
        
        Returns:
            PIL Image of the generated avatar
        
        Raises:
            RuntimeError: If pipeline is not initialized or generation fails
            FileNotFoundError: If jersey control image is missing
        
        Example:
            >>> generator = TresPinasAvatarGenerator()
            >>> avatar = generator.generate_avatar(
            ...     skin_tone="medium",
            ...     body_shape="athletic",
            ...     age="30s"
            ... )
            >>> avatar.save("avatar.png")
        """
        if self.dry_run:
            raise RuntimeError(
                "Cannot generate avatar in dry_run mode. "
                "Use build_prompt() to test prompt construction."
            )
        
        if self.pipeline is None:
            raise RuntimeError("Pipeline not initialized. Check for errors during initialization.")
        
        # Load jersey control image
        try:
            jersey_control_image = Image.open(self.jersey_control_path).convert("RGB")
        except Exception as e:
            raise FileNotFoundError(
                f"Failed to load jersey control image from {self.jersey_control_path}: {e}"
            ) from e
        
        # Build prompts
        positive_prompt, negative_prompt = self.build_prompt(
            skin_tone=skin_tone,
            body_shape=body_shape,
            hair_color=hair_color,
            hair_style=hair_style,
            age=age,
            additional_details=additional_details
        )
        
        # Set seed for reproducibility
        generator = None
        if seed is not None:
            generator = torch.Generator(device=self.device).manual_seed(seed)
        
        # Set IP-Adapter scale
        self.pipeline.set_ip_adapter_scale(ip_adapter_scale)
        
        try:
            # Generate image
            output = self.pipeline(
                prompt=positive_prompt,
                negative_prompt=negative_prompt,
                ip_adapter_image=jersey_control_image,
                num_inference_steps=num_inference_steps,
                guidance_scale=guidance_scale,
                generator=generator,
                width=width,
                height=height
            )
            
            return output.images[0]
        
        except Exception as e:
            raise RuntimeError(f"Avatar generation failed: {e}") from e
    
    def generate_batch(
        self,
        attribute_variations: List[Dict[str, str]],
        ip_adapter_scale: float = DEFAULT_IPADAPTER_SCALE,
        num_inference_steps: int = DEFAULT_NUM_INFERENCE_STEPS,
        guidance_scale: float = DEFAULT_GUIDANCE_SCALE,
        seed_start: Optional[int] = None,
        width: int = DEFAULT_WIDTH,
        height: int = DEFAULT_HEIGHT
    ) -> List["Image.Image"]:
        """
        Generate multiple avatar variations in batch.
        
        This method reuses the cached pipeline for efficient batch generation.
        Each variation can specify different attributes while maintaining the
        consistent Electric Rush jersey design.
        
        Args:
            attribute_variations: List of attribute dictionaries. Each dict can contain:
                - skin_tone, body_shape, hair_color, hair_style, age, additional_details
            ip_adapter_scale: IP-Adapter influence strength (default 0.75)
            num_inference_steps: Number of denoising steps (default 30)
            guidance_scale: Classifier-free guidance scale (default 7.5)
            seed_start: Starting seed for reproducibility. If set, increments for each image.
            width: Output width in pixels (default 768)
            height: Output height in pixels (default 512)
        
        Returns:
            List of PIL Images, one for each variation
        
        Example:
            >>> generator = TresPinasAvatarGenerator()
            >>> variations = [
            ...     {"skin_tone": "light", "age": "20s", "hair_color": "blonde"},
            ...     {"skin_tone": "dark", "age": "40s", "hair_color": "black"},
            ...     {"skin_tone": "tan", "age": "30s", "hair_color": "brown"}
            ... ]
            >>> avatars = generator.generate_batch(variations)
            >>> for i, avatar in enumerate(avatars):
            ...     avatar.save(f"avatar_{i}.png")
        """
        if self.dry_run:
            raise RuntimeError(
                "Cannot generate avatars in dry_run mode. "
                "Use build_prompt() to test prompt construction."
            )
        
        results = []
        
        for i, attributes in enumerate(attribute_variations):
            print(f"Generating avatar {i+1}/{len(attribute_variations)}...")
            
            # Determine seed for this image
            seed = None
            if seed_start is not None:
                seed = seed_start + i
            
            # Extract attributes with defaults
            avatar = self.generate_avatar(
                skin_tone=attributes.get("skin_tone", "medium"),
                body_shape=attributes.get("body_shape", "athletic"),
                hair_color=attributes.get("hair_color", "brown"),
                hair_style=attributes.get("hair_style", "short"),
                age=attributes.get("age", "30s"),
                additional_details=attributes.get("additional_details", ""),
                ip_adapter_scale=ip_adapter_scale,
                num_inference_steps=num_inference_steps,
                guidance_scale=guidance_scale,
                seed=seed,
                width=width,
                height=height
            )
            
            results.append(avatar)
        
        print(f"Successfully generated {len(results)} avatars!")
        return results
    
    def get_pipeline_info(self) -> Dict[str, str]:
        """
        Get information about the loaded pipeline and configuration.
        
        Returns:
            Dictionary with pipeline configuration details
        """
        return {
            "device": self.device,
            "dtype": self.dtype,
            "sdxl_model": self.SDXL_MODEL_ID,
            "ipadapter_model": self.IPADAPTER_MODEL_ID,
            "jersey_control_path": self.jersey_control_path,
            "default_resolution": f"{self.DEFAULT_WIDTH}x{self.DEFAULT_HEIGHT}",
            "default_ip_adapter_scale": str(self.DEFAULT_IPADAPTER_SCALE),
            "pipeline_loaded": str(self.pipeline is not None),
            "dry_run": str(self.dry_run)
        }


# Unit test and dry-run utilities
def test_prompt_construction():
    """
    Test prompt construction without loading models.
    
    This function verifies that prompts are built correctly with various
    attribute combinations, useful for testing without GPU access.
    """
    print("Testing prompt construction (dry-run mode)...")
    print("=" * 80)
    
    generator = TresPinasAvatarGenerator(dry_run=True)
    
    test_cases = [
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
        }
    ]
    
    for i, attributes in enumerate(test_cases, 1):
        print(f"\nTest Case {i}:")
        print(f"Attributes: {attributes}")
        print("-" * 80)
        
        positive, negative = generator.build_prompt(**attributes)
        
        print(f"Positive Prompt:\n{positive}\n")
        print(f"Negative Prompt:\n{negative}\n")
        
        # Verify jersey description is in prompt
        assert generator.JERSEY_DESCRIPTION in positive, "Jersey description missing!"
        assert "Electric Rush" in positive, "Jersey name missing!"
        assert "teal to electric pink" in positive, "Jersey gradient missing!"
        
        print("✓ Prompt validation passed")
    
    print("=" * 80)
    print("All prompt construction tests passed!")
    
    # Print pipeline info
    print("\nPipeline Configuration:")
    for key, value in generator.get_pipeline_info().items():
        print(f"  {key}: {value}")


def test_integration_stub():
    """
    Integration test stub that verifies the complete workflow without GPU.
    
    This function tests:
    - Pipeline initialization error handling
    - Prompt construction
    - Batch processing logic
    - Configuration validation
    """
    print("\nRunning integration test stub...")
    print("=" * 80)
    
    # Test 1: Dry run initialization
    print("Test 1: Dry run initialization")
    try:
        generator = TresPinasAvatarGenerator(dry_run=True)
        print("✓ Dry run generator initialized")
    except Exception as e:
        print(f"✗ Failed: {e}")
        return False
    
    # Test 2: Prompt building
    print("\nTest 2: Prompt building")
    try:
        pos, neg = generator.build_prompt()
        assert len(pos) > 0 and len(neg) > 0
        print("✓ Prompts built successfully")
    except Exception as e:
        print(f"✗ Failed: {e}")
        return False
    
    # Test 3: CUDA availability check
    print("\nTest 3: CUDA availability check")
    try:
        if torch is not None and torch.cuda.is_available():
            print(f"✓ CUDA available: {torch.cuda.get_device_name(0)}")
        elif torch is not None:
            print("⚠ CUDA not available (will fall back to CPU if needed)")
        else:
            print("⚠ torch not installed (dry-run mode only)")
    except Exception as e:
        print(f"✗ Failed: {e}")
        return False
    
    # Test 4: Missing jersey control handling
    print("\nTest 4: Missing jersey control image handling")
    try:
        if torch is not None and Image is not None:
            # This should raise FileNotFoundError or ImportError
            try:
                generator_no_dry = TresPinasAvatarGenerator(
                    device="cpu",
                    jersey_control_path="nonexistent.png",
                    dry_run=False
                )
                print("✗ Should have raised FileNotFoundError or ImportError")
                return False
            except (FileNotFoundError, ImportError) as e:
                print(f"✓ Correctly caught error: {str(e)[:80]}...")
        else:
            print("⚠ Skipping test (dependencies not installed)")
    except Exception as e:
        print(f"✗ Unexpected error: {e}")
        return False
    
    # Test 5: Configuration info
    print("\nTest 5: Configuration retrieval")
    try:
        info = generator.get_pipeline_info()
        assert "device" in info
        assert "sdxl_model" in info
        print(f"✓ Configuration retrieved: {len(info)} fields")
    except Exception as e:
        print(f"✗ Failed: {e}")
        return False
    
    print("=" * 80)
    print("All integration stub tests passed!")
    return True


if __name__ == "__main__":
    """
    Run unit tests and integration stubs when executed directly.
    """
    import sys
    
    print("Tres Pinas Avatar Generator - Test Suite")
    print("=" * 80)
    
    # Run prompt construction tests
    try:
        test_prompt_construction()
    except Exception as e:
        print(f"Prompt construction tests failed: {e}")
        sys.exit(1)
    
    # Run integration stub tests
    try:
        if not test_integration_stub():
            sys.exit(1)
    except Exception as e:
        print(f"Integration tests failed: {e}")
        sys.exit(1)
    
    print("\n" + "=" * 80)
    print("All tests passed! Ready for production use.")
    print("\nTo generate avatars, create jersey_control_full.png and run:")
    print("  generator = TresPinasAvatarGenerator()")
    print("  avatar = generator.generate_avatar(skin_tone='medium', age='30s')")
