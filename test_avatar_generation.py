#!/usr/bin/env python3
"""
Unit tests for avatar_generation.py

These tests can run without heavy dependencies installed.
"""

import unittest
from unittest.mock import Mock, patch, MagicMock
import sys
from pathlib import Path


class TestAvatarGeneratorBasics(unittest.TestCase):
    """Test basic functionality without loading models"""
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_dry_run_initialization(self, mock_image, mock_torch):
        """Test that dry-run mode initializes without loading models"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        
        self.assertTrue(generator.dry_run)
        self.assertIsNone(generator.pipeline)
        self.assertEqual(generator.device, "cuda")
        self.assertEqual(generator.dtype, "fp16")
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_prompt_construction(self, mock_image, mock_torch):
        """Test that prompts are built correctly"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        
        positive, negative = generator.build_prompt(
            skin_tone="medium",
            body_shape="athletic",
            hair_color="brown",
            hair_style="short",
            age="30s"
        )
        
        # Check positive prompt contains key elements
        self.assertIn("Electric Rush", positive)
        self.assertIn("teal to electric pink", positive)
        self.assertIn("vertical gradient", positive)
        self.assertIn("fitted aerodynamic cut", positive)
        self.assertIn("reflective trim", positive)
        self.assertIn("medium", positive)
        self.assertIn("athletic", positive)
        self.assertIn("brown", positive)
        self.assertIn("short", positive)
        self.assertIn("30s", positive)
        
        # Check negative prompt contains quality controls
        self.assertIn("low quality", negative)
        self.assertIn("blurry", negative)
        self.assertIn("wrong jersey design", negative)
        self.assertIn("wrong colors", negative)
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_jersey_description_locked(self, mock_image, mock_torch):
        """Test that jersey details remain consistent across different attributes"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        
        # Generate prompts with different attributes
        pos1, _ = generator.build_prompt(skin_tone="light", age="20s")
        pos2, _ = generator.build_prompt(skin_tone="dark", age="40s")
        pos3, _ = generator.build_prompt(skin_tone="tan", age="30s")
        
        # Jersey description should be identical in all
        jersey_desc = generator.JERSEY_DESCRIPTION
        self.assertIn(jersey_desc, pos1)
        self.assertIn(jersey_desc, pos2)
        self.assertIn(jersey_desc, pos3)
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_custom_attributes(self, mock_image, mock_torch):
        """Test that custom attributes are included in prompts"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        
        positive, _ = generator.build_prompt(
            skin_tone="olive",
            body_shape="swimmer",
            hair_color="auburn",
            hair_style="wavy",
            age="mid-30s",
            additional_details="outdoor setting, natural lighting"
        )
        
        self.assertIn("olive", positive)
        self.assertIn("swimmer", positive)
        self.assertIn("auburn", positive)
        self.assertIn("wavy", positive)
        self.assertIn("mid-30s", positive)
        self.assertIn("outdoor setting", positive)
        self.assertIn("natural lighting", positive)
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_get_pipeline_info(self, mock_image, mock_torch):
        """Test pipeline info retrieval"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        info = generator.get_pipeline_info()
        
        self.assertEqual(info["device"], "cuda")
        self.assertEqual(info["dtype"], "fp16")
        self.assertEqual(info["sdxl_model"], "stabilityai/stable-diffusion-xl-base-1.0")
        self.assertEqual(info["default_resolution"], "768x512")
        self.assertEqual(info["default_ip_adapter_scale"], "0.75")
        self.assertEqual(info["dry_run"], "True")
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_cuda_availability_check(self, mock_image, mock_torch):
        """Test CUDA availability error handling"""
        from avatar_generation import TresPinasAvatarGenerator
        
        # Mock CUDA not available
        mock_torch.cuda.is_available.return_value = False
        
        with self.assertRaises(RuntimeError) as context:
            TresPinasAvatarGenerator(device="cuda", dry_run=False)
        
        self.assertIn("CUDA is not available", str(context.exception))
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    @patch('avatar_generation.Path')
    def test_missing_jersey_control(self, mock_path, mock_image, mock_torch):
        """Test error handling for missing jersey control image"""
        from avatar_generation import TresPinasAvatarGenerator
        
        # Mock CUDA available but jersey control missing
        mock_torch.cuda.is_available.return_value = True
        mock_path.return_value.exists.return_value = False
        
        with self.assertRaises(FileNotFoundError) as context:
            TresPinasAvatarGenerator(device="cpu", dry_run=False)
        
        self.assertIn("Jersey control image not found", str(context.exception))
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_generate_avatar_in_dry_run_fails(self, mock_image, mock_torch):
        """Test that generate_avatar raises error in dry-run mode"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        
        with self.assertRaises(RuntimeError) as context:
            generator.generate_avatar()
        
        self.assertIn("Cannot generate avatar in dry_run mode", str(context.exception))
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def test_generate_batch_in_dry_run_fails(self, mock_image, mock_torch):
        """Test that generate_batch raises error in dry-run mode"""
        from avatar_generation import TresPinasAvatarGenerator
        
        generator = TresPinasAvatarGenerator(dry_run=True)
        
        with self.assertRaises(RuntimeError) as context:
            generator.generate_batch([{"skin_tone": "medium"}])
        
        self.assertIn("Cannot generate avatars in dry_run mode", str(context.exception))


class TestPromptVariations(unittest.TestCase):
    """Test various prompt construction scenarios"""
    
    @patch('avatar_generation.torch')
    @patch('avatar_generation.Image')
    def setUp(self, mock_image, mock_torch):
        """Set up test generator"""
        from avatar_generation import TresPinasAvatarGenerator
        self.generator = TresPinasAvatarGenerator(dry_run=True)
    
    def test_default_attributes(self):
        """Test prompt with default attributes"""
        positive, negative = self.generator.build_prompt()
        
        self.assertIn("medium", positive)  # default skin_tone
        self.assertIn("athletic", positive)  # default body_shape
        self.assertIn("brown", positive)  # default hair_color
        self.assertIn("short", positive)  # default hair_style
        self.assertIn("30s", positive)  # default age
    
    def test_young_athlete(self):
        """Test prompt for young athlete"""
        positive, _ = self.generator.build_prompt(
            skin_tone="light",
            body_shape="lean",
            hair_color="blonde",
            hair_style="short",
            age="20s"
        )
        
        self.assertIn("20s", positive)
        self.assertIn("light", positive)
        self.assertIn("lean", positive)
        self.assertIn("blonde", positive)
    
    def test_mature_athlete(self):
        """Test prompt for mature athlete"""
        positive, _ = self.generator.build_prompt(
            skin_tone="dark",
            body_shape="muscular",
            hair_color="gray",
            hair_style="bald",
            age="50s"
        )
        
        self.assertIn("50s", positive)
        self.assertIn("dark", positive)
        self.assertIn("muscular", positive)
        self.assertIn("gray", positive)
        self.assertIn("bald", positive)


class TestConfiguration(unittest.TestCase):
    """Test configuration constants"""
    
    def test_constants(self):
        """Test that important constants are defined correctly"""
        from avatar_generation import TresPinasAvatarGenerator
        
        self.assertEqual(TresPinasAvatarGenerator.DEFAULT_WIDTH, 768)
        self.assertEqual(TresPinasAvatarGenerator.DEFAULT_HEIGHT, 512)
        self.assertEqual(TresPinasAvatarGenerator.DEFAULT_IPADAPTER_SCALE, 0.75)
        self.assertEqual(TresPinasAvatarGenerator.DEFAULT_NUM_INFERENCE_STEPS, 30)
        self.assertEqual(TresPinasAvatarGenerator.DEFAULT_GUIDANCE_SCALE, 7.5)
        self.assertEqual(
            TresPinasAvatarGenerator.SDXL_MODEL_ID,
            "stabilityai/stable-diffusion-xl-base-1.0"
        )
        self.assertEqual(
            TresPinasAvatarGenerator.IPADAPTER_MODEL_ID,
            "h94/IP-Adapter"
        )


def run_tests():
    """Run all tests"""
    loader = unittest.TestLoader()
    suite = unittest.TestSuite()
    
    suite.addTests(loader.loadTestsFromTestCase(TestAvatarGeneratorBasics))
    suite.addTests(loader.loadTestsFromTestCase(TestPromptVariations))
    suite.addTests(loader.loadTestsFromTestCase(TestConfiguration))
    
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    return result.wasSuccessful()


if __name__ == "__main__":
    success = run_tests()
    sys.exit(0 if success else 1)
