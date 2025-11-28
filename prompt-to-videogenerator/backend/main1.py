#!/usr/bin/env python3
"""
🎬 PROMPT TO EDUCATIONAL VIDEO Generator - Backend Only
Generates fully narrated, visually supported 5-10 minute explainer videos from single prompts
"""

import os
import json
import requests
import openai
from pathlib import Path
from typing import List, Dict, Any, Optional
import subprocess
from datetime import datetime
import time
from dataclasses import dataclass, field
import logging
from PIL import Image, ImageDraw, ImageFont
import io
import base64
from dotenv import load_dotenv
from elevenlabs.client import ElevenLabs
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE
from moviepy.video.fx import Resize, Loop
from moviepy import CompositeVideoClip


load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO, 
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('video_generator.log', encoding='utf-8'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

import wave

def get_audio_duration(audio_path):
    """Get the duration of an audio file using ffprobe with fallbacks"""
    try:
        # Try MoviePy first (more reliable)
        from moviepy import AudioFileClip
        audio_clip = AudioFileClip(str(audio_path))
        duration = audio_clip.duration
        audio_clip.close()
        return duration
    except ImportError:
        pass
    except Exception as e:
        logger.warning(f"MoviePy audio duration failed: {e}")
    
    try:
        # Fallback to ffprobe
        cmd = [
            'ffprobe', '-v', 'error', '-show_entries',
            'format=duration', '-of',
            'default=noprint_wrappers=1:nokey=1', str(audio_path)
        ]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if result.returncode == 0:
            return float(result.stdout.strip())
    except Exception as e:
        logger.warning(f"ffprobe audio duration failed: {e}")
    
    # Last resort: estimate based on file size (very rough)
    try:
        file_size = Path(audio_path).stat().st_size
        # Rough estimate: 128kbps MP3 ≈ 16KB per second
        estimated_duration = file_size / 16000
        logger.warning(f"Using estimated duration: {estimated_duration:.1f}s")
        return max(30.0, estimated_duration)  # Minimum 30 seconds
    except:
        logger.warning("Could not determine audio duration, using default 60s")
        return 60.0  # Default duration

@dataclass
class SlideData:
    """Enhanced structure for individual slide content following the specified format"""
    slide_number: int
    title: str
    content: str
    key_points: List[str]
    narration_script: str
    duration: float
    image_prompt: Optional[str] = None
    video_prompt: Optional[str] = None
    has_image: bool = False
    has_video: bool = False
    image_path: Optional[str] = None
    video_path: Optional[str] = None
    audio_path: Optional[str] = None


class EducationalVideoGenerator:
    """Main class for generating educational explainer videos"""

    def __init__(self, config: Dict[str, Any], preferences: Dict[str, Any] = None):
        """Initialize with API keys and configuration"""
        logger.info("Initializing EducationalVideoGenerator")
        logger.info(f"Config received: {config}")
        logger.info(f"Preferences received: {preferences}")
        self.config = config
        self.preferences = preferences or {}
        
        # API clients setup
        logger.info("Setting up API clients")
        
        # Handle both camelCase and snake_case API key names
        openai_key = config.get('openaiApiKey') or config.get('openai_api_key')
        deepseek_key = config.get('deepseekApiKey') or config.get('deepseek_api_key')
        gemini_key = config.get('geminiApiKey') or config.get('gemini_api_key')
        
        self.openai_client = openai.OpenAI(api_key=openai_key)
        self.deepseek_api_key = deepseek_key
        self.deepseek_base_url = config.get(
            'deepseek_base_url', 'https://api.deepseek.com/v1')
        self.gemini_api_key = gemini_key
        logger.info(f"API setup complete - OpenAI: {'configured' if openai_key else 'missing'}, DeepSeek: {'configured' if deepseek_key else 'missing'}")
        
        
        # ElevenLabs TTS client initialization
        self.elevenlabs_client = None
        self.init_elevenlabs_client()

        # Load alphabet pronunciations
        pronunciations_path = Path(__file__).parent / "alphabet_pronunciations.json"
        try:
            with open(pronunciations_path, "r", encoding="utf-8") as f:
                self.alphabet_pronunciations = json.load(f)
        except Exception as e:
            logger.warning(f"Could not load alphabet_pronunciations.json: {e}")
            self.alphabet_pronunciations = {}
        
        # Output directory setup
        self.base_output_dir = Path(config.get(
            'output_dir', './educational_videos_output'))
        self.base_output_dir.mkdir(exist_ok=True)
        
        logger.info("Educational Video Generator initialized successfully")
    
    def init_elevenlabs_client(self):
        """Initialize ElevenLabs TTS client"""
        try:
            # Get ElevenLabs API key from config first, fallback to environment variable
            elevenlabs_api_key = self.config.get('elevenlabsApiKey') or os.getenv('ELEVENLABS_API_KEY')
            if not elevenlabs_api_key:
                logger.error("ElevenLabs API key not found in config or environment variables")
                self.elevenlabs_client = None
                return
                
            logger.info("Initializing ElevenLabs TTS client...")
            self.elevenlabs_client = ElevenLabs(api_key=elevenlabs_api_key)
            logger.info("ElevenLabs TTS client initialized successfully")
            
        except Exception as e:
            logger.error(f"Could not initialize ElevenLabs client: {e}")
            self.elevenlabs_client = None

    def generate_educational_video(self, topic_prompt: str) -> str:
        """
        Main pipeline: Generate complete educational video from topic prompt
        Following the 4-part educational structure
        Returns path to final video file
        """
        start_time = datetime.now()
        logger.info(f"Starting educational video generation for: {topic_prompt}")
        logger.info(f"Generation started at: {start_time.isoformat()}")
        
        try:
            # 1. Create project directory
            project_name = self._sanitize_filename(topic_prompt)
            project_dir = self._setup_project_directory(project_name)
            
            # 1.5. Setup logo if provided
            self._setup_logo(project_dir)
            
            # 2. LLM TOOL 1: Generate structured educational script
            script_data = self.script_writer_tool(topic_prompt, self.preferences)
            
            # 3. LLM TOOL 2&3: Generate media content (images/videos)
            self.combined_media_generator_tool(script_data['slides'], project_dir)
            
            # 4. LLM TOOL 4: Generate audio narration with voice selection
            self.audio_generator_tool(script_data['slides'], project_dir)
            
            # 5. Create educational PowerPoint presentation
            ppt_path = self._create_educational_ppt(script_data['slides'], project_dir)
            
            # 6. Assemble final video
            video_path = self._assemble_final_video(script_data['slides'], project_dir)
            
            # 7. Save project metadata in specified JSON format
            self._save_educational_metadata(script_data, project_dir, topic_prompt)
            
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()
            logger.info(f"Educational video generation complete: {video_path}")
            logger.info(f"Total generation time: {duration:.1f} seconds")
            logger.info(f"Generation completed at: {end_time.isoformat()}")
            return str(video_path)
            
        except Exception as e:
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()
            logger.error(f"Error in educational video generation after {duration:.1f}s: {e}")
            logger.error(f"Failed at: {end_time.isoformat()}")
            raise
    
    # =============================================================================
    # LLM TOOL 1: Script Writer Tool
    # =============================================================================
    
    def script_writer_tool(self, topic_prompt: str, user_preferences: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        LLM TOOL 1: Script writer tool
        Breaks down the topic into 4 main parts:
        - Introduction (1 min)
        - Key/Core Concept (4 min, broken into multiple slides)
        - Real-life application (1 min)
        - Summary and Conclusion (1 min)
        
        Returns structured JSON format as specified
        """
        logger.info("LLM TOOL 1: Generating structured educational script...")
        
        # Process user preferences
        preferences = user_preferences or {}
        target_audience = preferences.get('targetAudience', 'Beginners')
        complexity_level = preferences.get('complexityLevel', 50)
        video_length = preferences.get('videoLength', '5-7min')
        teaching_style = preferences.get('teachingStyle', 'Professional')
        
        # Map complexity level to descriptive terms
        if complexity_level < 25:
            complexity_desc = "very basic and beginner-friendly"
            audience_level = "complete beginners with no prior knowledge"
        elif complexity_level < 50:
            complexity_desc = "introductory with some detail"
            audience_level = "beginners with basic understanding"
        elif complexity_level < 75:
            complexity_desc = "intermediate with technical depth"
            audience_level = "intermediate learners with foundational knowledge"
        else:
            complexity_desc = "advanced and comprehensive"
            audience_level = "advanced learners seeking deep understanding"
        
        # Map video length to duration and slide count
        if video_length == "3-5min":
            target_duration = 240  # 4 minutes
            slide_range = "5-7"
            timing_guidance = "Keep explanations concise and focused"
        elif video_length == "7-10min":
            target_duration = 540  # 9 minutes
            slide_range = "8-12"
            timing_guidance = "Allow for more detailed explanations and examples"
        else:  # 5-7min (default)
            target_duration = 420  # 7 minutes
            slide_range = "7-10"
            timing_guidance = "Balance detail with clarity"
        
        system_prompt = f"""
        You are an expert educational content creator and instructional designer.
        You specialize in creating structured, engaging educational content that follows proven pedagogical principles.
        Your task is to create a comprehensive educational video script for 'thinkingcode educational' platform that breaks down complex topics into digestible, well-structured lessons.
        USER PREFERENCES:
        - Target Audience: {target_audience} ({audience_level})
        - Complexity Level: {complexity_desc}
        - Video Length: {video_length} (aim for {target_duration} seconds total)
        - Teaching Style: {teaching_style}
        - Slide Count: {slide_range} slides
        - Pacing: {timing_guidance}
        
        EDUCATIONAL STRUCTURE REQUIREMENTS:
        1. Introduction (1 min) - Hook, context, and overview
        2. Key/Core Concept ({int(target_duration/60)-1} min) - Main learning content, broken into multiple slides for complex topics
        3. Real-life Application (1 min) - Practical examples and use cases
        4. Summary and Conclusion (1 min) - Key takeaways and next steps
        
        CONTENT QUALITY REQUIREMENTS BASED ON USER PREFERENCES:
        - Explanations tailored for {target_audience} with {complexity_desc} content
        - Teaching style should be {teaching_style} in tone and approach
        - Progressive complexity building appropriate for {audience_level}
        - Concrete examples and analogies suitable for the target audience
        - Practical applications relevant to {target_audience}
        - Memorable key points that match the complexity level
        - Content depth should be {complexity_desc}
        - Voice and presentation style should reflect {teaching_style} approach
        """
        
        user_prompt = f"""
        Create a structured educational video script for the topic: "{topic_prompt}"
        
        IMPORTANT: Tailor the content for {target_audience} with {complexity_desc} explanations.
        Video should be {video_length} long with content appropriate for {audience_level}.
        Use {teaching_style} teaching style throughout the presentation.
        
        Follow this EXACT JSON format:
        {{
          "topic_prompt": "{topic_prompt}",
          "target_audience": "{target_audience}",
          "complexity_level": "{complexity_desc}",
          "video_length": "{video_length}",
          "teaching_style": "{teaching_style}",
          "generated_at": "{datetime.now().strftime('%Y-%m-%d')}",
          "total_slides": [number between {slide_range.replace('-', ' and ')}],
          "estimated_total_duration": {target_duration},
          "slides": [
            {{
              "slide_number": 1,
              "title": "Introduction",
              "content": "[Detailed content that hooks the learner and provides overview]",
              "key_points": ["[3-4 key points as bullet items]"],
              "narration_script": "[Complete narration text for this slide, natural, friendly tone and conversational. add welcome address like 'welcome to thinkingcode educational platform'. Tailor language and examples for {target_audience} at {complexity_desc} level using {teaching_style} teaching style]",
              "duration": 60.0
            }},
            {{
              "slide_number": 2,
              "title": "[Core Concept Title 1]",
              "content": "[First major concept explanation]",
              "key_points": ["[3-4 key points]"],
              "narration_script": "[Complete narration text, use {complexity_desc} explanations suitable for {target_audience} with {teaching_style} teaching style]",
              "duration": 60.0
            }},
            {{
              "slide_number": 3,
              "title": "[Core Concept Title 2]",
              "content": "[Second major concept explanation]",
              "key_points": ["[3-4 key points]"],
              "narration_script": "[Complete narration text, use {complexity_desc} explanations suitable for {target_audience} with {teaching_style} teaching style]",
              "duration": 60.0
            }},
            {{
              "slide_number": 4,
              "title": "[Core Concept Title 3]",
              "content": "[Third major concept explanation]",
              "key_points": ["[3-4 key points]"],
              "narration_script": "[Complete narration text, use {complexity_desc} explanations suitable for {target_audience} with {teaching_style} teaching style]",
              "duration": 60.0
            }},
            {{
              "slide_number": 5,
              "title": "[Core Concept Title 4]",
              "content": "[Fourth major concept explanation]",
              "key_points": ["[3-4 key points]"],
              "narration_script": "[Complete narration text, use {complexity_desc} explanations suitable for {target_audience} with {teaching_style} teaching style]",
              "duration": 60.0
            }},
            {{
              "slide_number": 6,
              "title": "Real-life Application",
              "content": "[Practical applications, examples, use cases]",
              "key_points": ["[3-4 practical examples]"],
              "narration_script": "[Complete narration text, use {complexity_desc} explanations suitable for {target_audience} with {teaching_style} teaching style]",
              "duration": 60.0
            }},
            {{
              "slide_number": 7,
              "title": "Summary and Conclusion",
              "content": "[Summary of key concepts, main takeaways, next steps]",
              "key_points": ["[3-4 key takeaways]"],
              "narration_script": "[Complete narration text, use {complexity_desc} explanations suitable for {target_audience} with {teaching_style} teaching style]",
              "duration": 60.0
            }}
          ]
        }}
        
        IMPORTANT GUIDELINES:
        - Narration should be conversational, like a knowledgeable teacher explaining to a student
        - Content should build progressively from basic to more advanced concepts
        - Include specific examples and real-world connections
        - Make it engaging and avoid dry, academic language
        - Ensure smooth transitions between slides

        IMPORTANT: Do NOT mention or recommend any external educational platforms (such as Coursera, Udemy, edX, Kaggle, etc).  
        If you need to recommend further learning, ONLY mention "thinkingcode" as the platform for additional resources or courses.

        CRITICAL JSON FORMATTING REQUIREMENTS:
        - Return ONLY valid JSON, no markdown code blocks, no additional text
        - Use double quotes for all strings, no single quotes
        - Escape any control characters (newlines, tabs, quotes) properly
        - Do not include any text before or after the JSON object
        - Ensure all JSON values are properly escaped
        
        Return ONLY the JSON, no additional text or formatting.
        """
        
        # america
        # return  self._create_fallback_script(topic_prompt)
        try:
            # Check if DeepSeek API key is available
            if not self.deepseek_api_key:
                logger.error("DeepSeek API key is not configured")
                raise ValueError("DeepSeek API key is required but not configured")
            
            # Call DeepSeek API for script generation
            logger.info("Making API call to DeepSeek for script generation")
            
            headers = {
                'Authorization': f'Bearer {self.deepseek_api_key}',
                'Content-Type': 'application/json'
            }
            
            data = {
                'model': 'deepseek-chat',
                'messages': [
                    {
                        'role': 'system',
                        'content': system_prompt
                    },
                    {
                        'role': 'user', 
                        'content': user_prompt
                    }
                ],
                'temperature': 0.7,
                'max_tokens': 4000
            }
            logger.info(f"DeepSeek API request data prepared: {data['messages'][1]['content'][:100]}...")
            response = requests.post(
                f"{self.deepseek_base_url}/chat/completions",
                headers=headers,
                json=data,
                timeout=300
            )
            logger.info(f"DeepSeek API response status: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                content = result['choices'][0]['message']['content'].strip()
                logger.info(f"DeepSeek API response length: {len(content)} characters")
                
                # Clean the content to remove potential control characters
                import re
                # Remove control characters except newlines and tabs
                cleaned_content = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', content)
                
                # Extract JSON from response
                json_start = cleaned_content.find('{')
                json_end = cleaned_content.rfind('}') + 1
                if json_start != -1 and json_end != 0:
                    json_content = cleaned_content[json_start:json_end]
                    
                    # Additional JSON cleaning - be more aggressive
                    # Remove any markdown code block markers
                    json_content = re.sub(r'```json\s*', '', json_content)
                    json_content = re.sub(r'```\s*$', '', json_content)
                    
                    # Fix common JSON issues
                    json_content = json_content.replace('\n', ' ')      # Replace actual newlines with spaces
                    json_content = json_content.replace('\r', ' ')      # Replace carriage returns
                    json_content = json_content.replace('\t', ' ')      # Replace tabs
                    
                    # Clean up multiple spaces
                    json_content = re.sub(r'\s+', ' ', json_content)
                    json_content = json_content.strip()
                    
                    try:
                        script_data = json.loads(json_content)
                        
                        # Validate the structure
                        if not isinstance(script_data, dict) or 'slides' not in script_data:
                            logger.error("Invalid script structure - missing 'slides' key")
                            raise ValueError("Invalid script structure")
                        
                        logger.info(f"Successfully generated {len(script_data['slides'])} slides from DeepSeek API")
                        logger.info(f"Script topic: {script_data.get('topic_prompt', 'Unknown')}")
                        return script_data
                        
                    except json.JSONDecodeError as e:
                        logger.error(f"JSON parsing failed: {e}")
                        logger.error(f"Error at position {e.pos if hasattr(e, 'pos') else 'unknown'}")
                        logger.error(f"Problematic JSON content (first 300 chars): {json_content[:300]}")
                        
                        # Try one more time with even more aggressive cleaning
                        try:
                            # Remove any remaining problematic characters
                            ultra_clean = re.sub(r'[^\x20-\x7E\s]', '', json_content)
                            ultra_clean = re.sub(r'\\(?!["\\/bfnrt])', '', ultra_clean)  # Remove invalid escapes
                            script_data = json.loads(ultra_clean)
                            
                            if isinstance(script_data, dict) and 'slides' in script_data:
                                logger.info("Successfully parsed JSON after ultra-cleaning")
                                return script_data
                            else:
                                raise ValueError("Invalid script structure after ultra-cleaning")
                                
                        except:
                            logger.error("Even ultra-cleaning failed, falling back to default structure")
                            raise ValueError(f"Invalid JSON in DeepSeek response: {e}")
                else:
                    logger.error("Could not extract JSON from DeepSeek response")
                    logger.error(f"Response content (first 200 chars): {cleaned_content[:200]}")
                    raise ValueError("Could not extract JSON from DeepSeek response")
            else:
                logger.error(f"DeepSeek API failed with status {response.status_code}: {response.text}")
                raise Exception(f"DeepSeek API failed with status {response.status_code}: {response.text}")
                
        except Exception as e:
            logger.error(f"Error in script generation: {e}")
            logger.info("Falling back to default script structure")
            # Return fallback structure
            return self._create_fallback_script(topic_prompt)

    def _create_fallback_script(self, topic_prompt: str) -> Dict[str, Any]:
        """Create fallback script structure when API fails"""
        return {
            "topic_prompt": topic_prompt,
            "generated_at": datetime.now().strftime('%Y-%m-%d'),
            "total_slides": 7,
            "estimated_total_duration": 420.0,
            "slides": [
                {
                    "slide_number": 1,
                    "title": "Introduction",
                    "content": f"Welcome to our exploration of {topic_prompt}. This topic is fundamental to understanding modern technology and has wide-ranging applications in various fields.",
                    "key_points": ["Definition and basic concept", "Why it matters", "What we'll learn today", "Prerequisites"],
                    "narration_script": f"Hello and welcome! Today we're going to explore {topic_prompt}. This is an important concept that you'll encounter in many areas of technology and science. By the end of this video, you'll have a solid understanding of what it is, how it works, and why it's so valuable. Let's get started!",
                    "duration": 60.0
                },
                {
                    "slide_number": 2,
                    "title": f"Core Concept: What is {topic_prompt}?",
                    "content": f"At its core, {topic_prompt} represents a fundamental concept that serves as a building block for more complex ideas and applications.",
                    "key_points": ["Basic definition", "Key characteristics", "How it works", "Core principles"],
                    "narration_script": f"Let's start with the basics. {topic_prompt} is essentially a way to represent and work with information. Think of it as a fundamental building block that enables us to solve complex problems in an elegant way.",
                    "duration": 60.0
                },
                {
                    "slide_number": 3,
                    "title": f"Key Components of {topic_prompt}",
                    "content": f"Understanding the components and structure of {topic_prompt} helps us grasp how it functions and why it's so effective.",
                    "key_points": ["Main components", "How parts work together", "Structure and organization", "Key relationships"],
                    "narration_script": f"Now let's break down the key components. Every instance of {topic_prompt} has several important parts that work together. Understanding these components will help you see the bigger picture.",
                    "duration": 60.0
                },
                {
                    "slide_number": 4,
                    "title": f"How {topic_prompt} Works",
                    "content": f"The mechanism behind {topic_prompt} involves specific processes and methods that make it both powerful and practical.",
                    "key_points": ["Step-by-step process", "Key mechanisms", "Input and output", "Optimization aspects"],
                    "narration_script": f"Let's dive into how {topic_prompt} actually works. The process involves several steps that transform input into meaningful output. Each step builds on the previous one to create the final result.",
                    "duration": 60.0
                },
                {
                    "slide_number": 5,
                    "title": f"Advanced Aspects of {topic_prompt}",
                    "content": f"Beyond the basics, {topic_prompt} has sophisticated features and capabilities that make it suitable for complex applications.",
                    "key_points": ["Advanced features", "Scalability aspects", "Performance considerations", "Optimization techniques"],
                    "narration_script": f"As we go deeper, we discover that {topic_prompt} has some really sophisticated capabilities. These advanced features are what make it so powerful in real-world applications.",
                    "duration": 60.0
                },
                {
                    "slide_number": 6,
                    "title": "Real-life Application",
                    "content": f"{topic_prompt} finds applications across numerous industries and use cases, solving real problems and creating value.",
                    "key_points": ["Industry applications", "Common use cases", "Success stories", "Future potential"],
                    "narration_script": f"Now for the exciting part - where do we actually use {topic_prompt}? You'll find it everywhere from web applications to mobile apps, from research to commercial products. Let me show you some concrete examples.",
                    "duration": 60.0
                },
                {
                    "slide_number": 7,
                    "title": "Summary and Conclusion",
                    "content": f"We've covered the fundamentals of {topic_prompt}, from basic concepts to real-world applications. This foundation prepares you for more advanced exploration.",
                    "key_points": ["Key takeaways", "Main benefits", "Next steps for learning", "Resources for further study"],
                    "narration_script": f"Let's wrap up what we've learned about {topic_prompt}. We started with the basics, explored how it works, and saw real applications. You now have a solid foundation to build upon. Keep exploring and practicing!",
                    "duration": 60.0
                }
            ]
        }
    
    def _sanitize_filename(self, text: str) -> str:
        """Convert topic to safe filename"""
        import re
        # Remove special characters and spaces
        safe_name = re.sub(r'[^\w\s-]', '', text.strip())
        safe_name = re.sub(r'[-\s]+', '_', safe_name)
        return safe_name.lower()[:50]  # Limit length

    def _setup_project_directory(self, project_name: str) -> Path:
        """Create organized project directory structure"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        project_dir = self.base_output_dir / f"{project_name}_{timestamp}"

        # Create subdirectories
        (project_dir / "slides").mkdir(parents=True, exist_ok=True)
        (project_dir / "images").mkdir(exist_ok=True)
        (project_dir / "videos").mkdir(exist_ok=True)
        (project_dir / "audio").mkdir(exist_ok=True)
        (project_dir / "assets").mkdir(exist_ok=True)

        logger.info(f"Created project directory: {project_dir}")
        return project_dir
    
    # =============================================================================
    # LLM TOOL 2: Image Generator Tool  
    # =============================================================================
    
    def image_generator_tool(self, slides: List[Dict[str, Any]], project_dir: Path):
        """
        LLM TOOL 2: Image Generator
        Analyzes content and narration_script from generated script and finds potential image content
        to display like flowcharts, infographics, real pictures, Venn diagrams, pyramid charts, 
        mind maps, timelines, etc.
        
        If potential image generation content is present:
        1. Determines what should be the image
        2. Creates well-structured prompt for DALL-E image generation
        3. If no potential image content, skips the slide
        """
        logger.info("LLM TOOL 2: Analyzing content for image generation opportunities...")
        
        images_dir = project_dir / "images"
        
        for slide_data in slides:
            logger.info(f"   Analyzing slide {slide_data['slide_number']}: {slide_data['title']}")
            
            # Analyze if this slide needs an image
            image_analysis = self._analyze_slide_for_image_potential(slide_data)
            
            if image_analysis['should_generate_image']:
                logger.info(f"   ✅ Image potential found: {image_analysis['image_type']}")
                
                # Generate image using DALL-E
                try:
                    image_path = self._generate_dalle_image(
                        image_analysis['dalle_prompt'], 
                        slide_data['slide_number'],
                        images_dir
                    )
                    
                    # Update slide data with image information
                    slide_data['has_image'] = True
                    slide_data['image_prompt'] = image_analysis['dalle_prompt']
                    slide_data['image_path'] = str(image_path)
                    
                    logger.info(f"   🖼️ Generated image: {image_path.name}")
                    
                except Exception as e:
                    logger.error(f"   ❌ Failed to generate image for slide {slide_data['slide_number']}: {e}")
                    # Create fallback image
                    fallback_path = self._create_fallback_image_for_slide(slide_data, images_dir)
                    slide_data['has_image'] = True
                    slide_data['image_path'] = str(fallback_path)
                    
            else:
                logger.info(f"   ⭐️ No image needed for slide {slide_data['slide_number']}")
                slide_data['has_image'] = False
                slide_data['image_prompt'] = None
                slide_data['image_path'] = None
    
    def _analyze_slide_for_image_potential(self, slide_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze slide content to determine if an image would be beneficial
        and what type of image would work best
        """
        
        analysis_prompt = f"""
        You are an expert educational visual designer and professional image generation DALL-E prompt writer. Analyze the following slide content to determine if a visual image would enhance learning and what type of image would be most effective.
        
        SLIDE CONTENT:
        Title: {slide_data['title']}
        Content: {slide_data['content']}
        Key Points: {', '.join(slide_data['key_points'])}
        Narration: {slide_data['narration_script']}
        
        POTENTIAL IMAGE TYPES TO CONSIDER:
        - flowchart: For processes, workflows, decision trees
        - infographic: For statistics, comparisons, data visualization
        - diagram: For technical concepts, system architecture, relationships
        - venn_diagram: For overlapping concepts, relationships, comparisons
        - pyramid_chart: For hierarchical information, levels, priorities
        - mind_map: For connected concepts, brainstorming, topic breakdown
        - timeline: For chronological information, historical development
        - real_photo: For concrete objects, people, places, historical figures
        - conceptual_illustration: For abstract concepts, metaphors, analogies
        - graph_chart: For data trends, statistics, numerical relationships
        - before_after: For transformations, improvements, changes
        - step_by_step: For tutorials, instructions, processes
        
        ANALYSIS CRITERIA:
        1. Would a visual significantly improve understanding?
        2. Is there complex information that would benefit from visualization?
        3. Are there relationships, processes, or hierarchies to show?
        4. Would concrete imagery help with abstract concepts?
        
        Return your analysis in this EXACT JSON format:
        {{
            "should_generate_image": true/false,
            "confidence": "high/medium/low",
            "image_type": "[one of the types above or 'none']",
            "reasoning": "[explain why this image type would or wouldn't help]",
            "dalle_prompt": "[if should_generate_image is true, provide detailed DALL-E prompt, otherwise empty string]"
        }}
        **DALL·E Prompt Guidelines (if should_generate_image = true):**

        When "should_generate_image" = true, generate a "dalle_prompt" that follows these rules:

        1. Style & Purpose
        * Educational, professional, modern, clean
        * High clarity: visuals should explain, not decorate
        * Minimal clutter, focus on the concept being taught
        2. Visual Elements
        * Include specific technical objects (e.g., Java Virtual Machine box, arrows showing bytecode flow, multiple operating systems as icons)
        * Use metaphors when helpful (e.g., “universal translator machine” for JVM, “pipeline” for data flow)
        * Avoid text labels (text will be added separately in slides)
        3. Composition & Perspective
        * Prefer diagrammatic, wide-shot, or isometric views for clarity
        * Balanced layout, centered key elements
        * If process-oriented → flow left-to-right or top-to-bottom
        4. Colors & Mood
        * Bright, engaging, high-contrast colors
        * Consistent with tech/education theme: blues, teals, purples, whites, subtle gradients
        * Mood: clear, logical, futuristic but approachable
        5. Lighting & Atmosphere
        * Even lighting, no dramatic shadows
        * Crisp, digital illustration style (not painterly unless explicitly metaphorical)
        6. Optional Style Tags
        * “professional infographic style”
        * “flat vector illustration”
        * “3D isometric diagram”
        * “minimalist technical schematic”
        7. Technical Emphasis
        * For computer science: show flow, architecture, hierarchy, system interactions
        * For programming languages: include logos/icons subtly if helpful, but avoid copyrighted branded graphics unless abstracted (e.g., “generic coffee cup symbol instead of official Java logo”)
        8. Format
        * 16:9 aspect ratio
        * No text overlays
        * JSON field "dalle_prompt" must be a single concise, descriptive paragraph
            
        Return ONLY the JSON, no additional text.
        """
        try:
            logger.info(f"Analyzing slide {slide_data} for image potential")
            # Use DeepSeek for analysis
            headers = {
                'Authorization': f'Bearer {self.deepseek_api_key}',
                'Content-Type': 'application/json'
            }
            
            data = {
                'model': 'deepseek-chat',
                'messages': [
                    {
                        'role': 'system',
                        'content': 'You are an expert educational visual designer who analyzes content for optimal image generation opportunities.'
                    },
                    {
                        'role': 'user',
                        'content': analysis_prompt
                    }
                ],
                'temperature': 0.8,
                'max_tokens': 5000
            }
            
            response = requests.post(
                f"{self.deepseek_base_url}/chat/completions",
                headers=headers,
                json=data,
                timeout=300
            )
            logger.info(f"Image analysis API response status: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                content = result['choices'][0]['message']['content'].strip()
                logger.info(f"image analysis: {content[:500]}... (length: {len(content)} characters)")
                
                # Extract JSON from response
                json_start = content.find('{')
                json_end = content.rfind('}') + 1
                if json_start != -1 and json_end != 0:
                    json_content = content[json_start:json_end]
                    return json.loads(json_content)
                    
            # Fallback analysis
            return self._fallback_image_analysis(slide_data)
            
        except Exception as e:
            logger.warning(f"Error in image analysis: {e}")
            return self._fallback_image_analysis(slide_data)
    
    def _fallback_image_analysis(self, slide_data: Dict[str, Any]) -> Dict[str, Any]:
        """Simple fallback analysis when API fails"""
        title = slide_data['title'].lower()
        content = slide_data['content'].lower()
        
        # Simple keyword-based analysis
        if any(word in title + content for word in ['process', 'step', 'flow', 'workflow']):
            return {
                "should_generate_image": True,
                "confidence": "medium",
                "image_type": "flowchart",
                "reasoning": "Content suggests a process that would benefit from flowchart visualization",
                "dalle_prompt": f"Professional educational flowchart illustration showing {slide_data['title']}. Clean, modern design with bright colors, clear arrows and boxes, no text overlays, 16:9 aspect ratio, suitable for educational presentation."
            }
        elif any(word in title + content for word in ['concept', 'idea', 'principle', 'theory']):
            return {
                "should_generate_image": True,
                "confidence": "medium", 
                "image_type": "conceptual_illustration",
                "reasoning": "Abstract concept would benefit from visual metaphor",
                "dalle_prompt": f"Modern educational illustration representing {slide_data['title']}. Clean, professional design with engaging colors, visual metaphors, no text, 16:9 aspect ratio, suitable for learning."
            }
        else:
            # Default: generate simple conceptual image
            return {
                "should_generate_image": True,
                "confidence": "low",
                "image_type": "conceptual_illustration",
                "reasoning": "General educational content can benefit from supporting visual",
                "dalle_prompt": f"Clean educational illustration related to {slide_data['title']}. Modern, professional design with bright engaging colors, suitable for educational presentation, no text overlays, 16:9 aspect ratio."
            }
    
    def _generate_dalle_image(self, prompt: str, slide_number: int, images_dir: Path) -> Path:
        """Generate image using DALL-E 3"""
        try:
            response = self.openai_client.images.generate(
                model="dall-e-3",
                prompt=prompt,
                size="1792x1024",  # 16:9 aspect ratio
                quality="standard",
                n=1
            )
            # Download and save image
            image_url = response.data[0].url
            image_response = requests.get(image_url, timeout=300)
            image_response.raise_for_status()
            
            image_path = images_dir / f"slide_{slide_number:02d}.png"
            with open(image_path, 'wb') as f:
                f.write(image_response.content)
                
            return image_path
            
        except Exception as e:
            logger.error(f"DALL-E image generation failed: {e}")
            raise   
    
    def _create_fallback_image_for_slide(self, slide_data: Dict[str, Any], images_dir: Path) -> Path:
        """Create simple fallback image when DALL-E fails"""
        try:
            # Create a simple colored background with slide information
            img = Image.new('RGB', (1792, 1024), color=(70, 130, 180))  # Educational blue
            draw = ImageDraw.Draw(img)
            
            # Try to use a system font
            try:
                title_font = ImageFont.truetype("arial.ttf", 80)
                content_font = ImageFont.truetype("arial.ttf", 40)
            except:
                title_font = ImageFont.load_default()
                content_font = ImageFont.load_default()
            
            # Add slide title
            title_text = f"Slide {slide_data['slide_number']}: {slide_data['title']}"
            title_bbox = draw.textbbox((0, 0), title_text, font=title_font)
            title_width = title_bbox[2] - title_bbox[0]
            title_x = (1792 - title_width) // 2
            draw.text((title_x, 200), title_text, fill='white', font=title_font)
            
            # Add key points
            y_offset = 400
            for point in slide_data['key_points'][:3]:  # Show first 3 points
                point_text = f"• {point}"
                point_bbox = draw.textbbox((0, 0), point_text, font=content_font)
                point_width = point_bbox[2] - point_bbox[0]
                point_x = (1792 - point_width) // 2
                draw.text((point_x, y_offset), point_text, fill='lightgray', font=content_font)
                y_offset += 80
            
            # Save fallback image
            image_path = images_dir / f"slide_{slide_data['slide_number']:02d}_fallback.png"
            img.save(image_path)
            
            return image_path
            
        except Exception as e:
            logger.error(f"Failed to create fallback image: {e}")
            raise
    
    # =============================================================================
    # LLM TOOL 3: Video Generator Tool
    # =============================================================================
    
    def video_generator_tool(self, slides: List[Dict[str, Any]], project_dir: Path):
        """
        LLM TOOL 3: Video Generator
        Analyzes content and narration_script from generated script and finds potential short video clips
        to display. If potential video content is present:
        1. Determines what should be the video content 
        2. Creates well-structured JSON prompt for Gemini VEO V3 video generation
        3. If no potential video content, skips the slide
        """
        logger.info("LLM TOOL 3: Analyzing content for video generation opportunities...")
        
        videos_dir = project_dir / "videos"
        
        for slide_data in slides:
            logger.info(f"   Analyzing slide {slide_data['slide_number']}: {slide_data['title']}")
            
            # Analyze if this slide would benefit from a video clip
            video_analysis = self._analyze_slide_for_video_potential(slide_data)
            
            if video_analysis['should_generate_video']:
                logger.info(f"   ✅ Video potential found: {video_analysis['video_type']}")
                
                # Generate video using Gemini VEO V3
                try:
                    video_path = self._generate_gemini_video(
                        video_analysis['gemini_prompt'],
                        slide_data['slide_number'],
                        videos_dir
                    )
                    
                    # Update slide data with video information
                    slide_data['has_video'] = True
                    slide_data['video_prompt'] = video_analysis['gemini_prompt']
                    slide_data['video_path'] = str(video_path)
                    
                    logger.info(f"   🎥 Generated video: {video_path.name}")
                    
                except Exception as e:
                    logger.error(f"   ❌ Failed to generate video for slide {slide_data['slide_number']}: {e}")
                    # For now, skip video generation if it fails
                    slide_data['has_video'] = False
                    slide_data['video_prompt'] = None
                    slide_data['video_path'] = None
                    
            else:
                logger.info(f"   ⭐️ No video needed for slide {slide_data['slide_number']}")
                slide_data['has_video'] = False
                slide_data['video_prompt'] = None
                slide_data['video_path'] = None
    
    def _analyze_slide_for_video_potential(self, slide_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze slide content to determine if a short video clip would enhance learning
        and what type of video content would be most effective
        """
        return {
                "should_generate_video": False,
                "confidence": "high",
                "video_type": "none",
                "reasoning": "Static visual content is more appropriate for this type of information",
                "gemini_prompt": {}
            }
    
    def _fallback_video_analysis(self, slide_data: Dict[str, Any]) -> Dict[str, Any]:
        """Simple fallback analysis when API fails"""
        title = slide_data['title'].lower()
        content = slide_data['content'].lower()
        
        # Conservative approach - only generate videos for clearly dynamic content
        if any(word in title + content for word in ['process', 'flow', 'step', 'transform', 'change', 'animation', 'movement']):
            return {
                "should_generate_video": True,
                "confidence": "medium",
                "video_type": "process_animation",
                "reasoning": "Content suggests dynamic process that would benefit from animation",
                "gemini_prompt": {
                    "prompt": f"Professional educational animation showing {slide_data['title']}. Clean, modern visualization with smooth transitions, educational style, no text overlays.",
                    "duration": "7 seconds",
                    "style": "clean professional educational animation",
                    "camera_movement": "smooth zoom",
                    "elements": ["clear visual progression", "educational graphics", "smooth transitions"],
                    "mood": "professional educational"
                }
            }
        else:
            # Most content doesn't need video - prefer static images for clarity
            return {
                "should_generate_video": False,
                "confidence": "high",
                "video_type": "none",
                "reasoning": "Static visual content is more appropriate for this type of information",
                "gemini_prompt": {}
            }

    def combined_media_generator_tool(self, slides: List[Dict[str, Any]], project_dir: Path):
        """
        Combined tool that ensures mutually exclusive media generation.
        Replaces separate image_generator_tool and video_generator_tool calls.
        """
        logger.info("LLM TOOL 2&3: Analyzing content for optimal media generation...")
        
        images_dir = project_dir / "images"
        videos_dir = project_dir / "videos"
        
        for slide_data in slides:
            logger.info(f"   Analyzing slide {slide_data['slide_number']}: {slide_data['title']}")
            
            # Analyze both media types
            image_analysis = self._analyze_slide_for_image_potential(slide_data)
            video_analysis = self._analyze_slide_for_video_potential(slide_data)
            
            # Determine which media type to use
            media_decision = self._determine_media_priority(slide_data, image_analysis, video_analysis)
            
            # Initialize all media fields to False/None
            slide_data['has_image'] = False
            slide_data['image_prompt'] = None
            slide_data['image_path'] = None
            slide_data['has_video'] = False
            slide_data['video_prompt'] = None
            slide_data['video_path'] = None
            
            # Generate selected media type
            if media_decision['type'] == 'image':
                try:
                    image_path = self._generate_dalle_image(
                        image_analysis['dalle_prompt'], 
                        slide_data['slide_number'],
                        images_dir
                    )
                    slide_data['has_image'] = True
                    slide_data['image_prompt'] = image_analysis['dalle_prompt']
                    slide_data['image_path'] = str(image_path)
                    slide_data['has_video'] = False
                    slide_data['video_prompt'] = None
                    slide_data['video_path'] = None
                    logger.info(f"   🖼️  Generated image: {image_path.name} ({media_decision['reason']})")
                    
                except Exception as e:
                    logger.error(f"   ❌ Image generation failed: {e}")
                    fallback_path = self._create_fallback_image_for_slide(slide_data, images_dir)
                    slide_data['has_image'] = True
                    slide_data['image_path'] = str(fallback_path)
                    slide_data['has_video'] = False
                    slide_data['video_prompt'] = None
                    slide_data['video_path'] = None
                    
            elif media_decision['type'] == 'video':
                try:
                    video_path = self._generate_gemini_video(
                        video_analysis['gemini_prompt'],
                        slide_data['slide_number'],
                        videos_dir
                    )
                    slide_data['has_video'] = True
                    slide_data['video_prompt'] = video_analysis['gemini_prompt']
                    slide_data['video_path'] = str(video_path)
                    slide_data['has_image'] = False
                    slide_data['image_prompt'] = None
                    slide_data['image_path'] = None
                    logger.info(f"   🎥 Generated video: {video_path.name} ({media_decision['reason']})")
                    
                except Exception as e:
                    logger.error(f"   ❌ Video generation failed: {e}")
                    slide_data['has_video'] = False
                    slide_data['video_prompt'] = None
                    slide_data['video_path'] = None
                    slide_data['has_image'] = False
                    slide_data['image_prompt'] = None
                    slide_data['image_path'] = None
                                
            else:
                # No media generated, ensure both groups are false/None
                slide_data['has_image'] = False
                slide_data['image_prompt'] = None
                slide_data['image_path'] = None
                slide_data['has_video'] = False
                slide_data['video_prompt'] = None
                slide_data['video_path'] = None
                logger.info(f"   ⭐️ No media generated for slide {slide_data['slide_number']} ({media_decision['reason']})")   
        
    def _generate_gemini_video(self, prompt_data: Dict[str, Any], slide_number: int, videos_dir: Path) -> Path:
        """
        Generate video using Gemini VEO V3 API
        Note: This is a placeholder implementation as Gemini VEO V3 API may not be publicly available
        """
        try:
            # This is a placeholder for Gemini VEO V3 integration
            # In a real implementation, you would use the actual Gemini VEO V3 API
            
            logger.warning("⚠️  Gemini VEO V3 API integration not yet available - creating placeholder")
            
            # For now, create a placeholder video file
            video_path = videos_dir / f"slide_{slide_number:02d}.mp4"
            
            # Create a simple placeholder video using ffmpeg (solid color with duration)
            duration = 7  # seconds
            cmd = [
                'ffmpeg', '-f', 'lavfi', '-i', f'color=c=blue:size=1920x1080:duration={duration}',
                '-c:v', 'libx264', '-t', str(duration), '-pix_fmt', 'yuv420p',
                '-y', str(video_path)
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
            
            if result.returncode == 0:
                logger.info(f"   🎥 Created placeholder video: {video_path.name}")
                return video_path
            else:
                raise Exception(f"FFmpeg failed: {result.stderr}")
                
        except Exception as e:
            logger.error(f"Video generation failed: {e}")
            raise

    def _determine_media_priority(self, slide_data: Dict[str, Any], image_analysis: Dict[str, Any], video_analysis: Dict[str, Any]) -> Dict[str, str]:
        """Determine which media type to prioritize for a slide"""
        
        # Priority rules:
        # 1. If both suggest generation, prefer video for dynamic content, image for static
        # 2. If only one suggests generation, use that one
        # 3. If neither suggests generation, create basic image
        
        should_generate_image = image_analysis.get('should_generate_image', False)
        should_generate_video = video_analysis.get('should_generate_video', False)
        
        image_confidence = image_analysis.get('confidence', 'low')
        video_confidence = video_analysis.get('confidence', 'low')
        
        if should_generate_video and should_generate_image:
            # Both suggest generation - choose based on content type and confidence
            if video_confidence == 'high' or 'process' in slide_data.get('title', '').lower():
                return {
                    'type': 'video',
                    'reason': f'Video preferred for dynamic content (confidence: {video_confidence})'
                }
            else:
                return {
                    'type': 'image', 
                    'reason': f'Image preferred for static content (confidence: {image_confidence})'
                }
        
        elif should_generate_video:
            return {
                'type': 'video',
                'reason': f'Only video analysis suggested generation (confidence: {video_confidence})'
            }
        
        elif should_generate_image:
            return {
                'type': 'image',
                'reason': f'Only image analysis suggested generation (confidence: {image_confidence})'
            }
        
        else:
            # Neither suggested generation - default to image for educational content
            return {
                'type': 'image',
                'reason': 'Default image generation for educational support'
            }
    
    # =============================================================================
    # LLM TOOL 4: Audio Generator Tool
    # =============================================================================
    
    def audio_generator_tool(self, slides: List[Dict[str, Any]], project_dir: Path):
        """
        LLM TOOL 4: Audio Generator with comprehensive debugging
        """
        selected_voice = self.preferences.get('selectedVoice', 'alice')
        logger.info(f"LLM TOOL 4: Generating audio narration with {selected_voice} voice...")
        
        audio_dir = project_dir / "audio"
        
        if self.elevenlabs_client is None:
            logger.error("ElevenLabs client not available, creating silent audio files")
            for slide_data in slides:
                self._create_silent_audio_for_slide(slide_data, audio_dir)
            return
        
        # Select appropriate voice based on configuration
        voice_config = self._get_voice_configuration()
        logger.info(f"voice_config {voice_config}")
        
        for slide_data in slides:
            logger.info(f"   Generating audio for slide {slide_data['slide_number']}: {slide_data['title'][:30]}...")
            
            try:
                # Clean narration script for better ElevenLabs TTS
                clean_script = self._clean_narration_for_tts(slide_data['narration_script'])
                logger.info(f"   📝 Clean script: {clean_script[:100]}...")
                
                # Generate audio using ElevenLabs TTS with voice configuration
                audio_path = self._generate_tts_audio(
                    clean_script, 
                    slide_data['slide_number'],
                    audio_dir,
                    voice_config
                )
                
                # Debug the generated audio file
                audio_debug = self._debug_audio_file(str(audio_path))
                if audio_debug.get('duration', 0) < 1:
                    logger.warning(f"⚠️ Generated audio is very short: {audio_debug.get('duration', 0)}s")
                
                # Update slide data
                slide_data['audio_path'] = str(audio_path)
                slide_data['duration'] = audio_debug.get('duration', 60.0)
                
                logger.info(f"   ✅ Generated audio: {audio_path.name} ({audio_debug.get('duration', 0):.1f}s)")
                
            except Exception as e:
                logger.error(f"   ❌ Failed to generate audio for slide {slide_data['slide_number']}: {e}")
                # Create silent audio as fallback
                silent_path = self._create_silent_audio_for_slide(slide_data, audio_dir)
                slide_data['audio_path'] = str(silent_path)
                slide_data['duration'] = 60.0
    
    def _get_voice_configuration(self) -> Dict[str, Any]:
        """Get ElevenLabs voice configuration based on user settings"""
        # Map selected voices to specific ElevenLabs voice IDs
        teaching_style = self.preferences.get('teachingStyle', 'Professional')
        selected_voice = self.preferences.get('selectedVoice', 'alice')
        voice_speed = self.preferences.get('voiceSpeed', 'Normal')
        
        voice_configs = {
            'alice': {
                'voice_id': 'Xb7hH8MSUJpSbSDYk0k2',
                'teaching_style': teaching_style,
                'speed': self._map_speed_to_elevenlabs(voice_speed)
            },
            'aria': {
                'voice_id': '9BWtsMINqrJLrRacOk9x',
                'teaching_style': teaching_style,
                'speed': self._map_speed_to_elevenlabs(voice_speed)
            },
            'bill': {
                'voice_id': 'pqHfZKP75CvOlQylNhV4',
                'teaching_style': teaching_style,
                'speed': self._map_speed_to_elevenlabs(voice_speed)
            },
            'brian': {
                'voice_id': 'nPczCjzI2devNBz1zQrb',
                'teaching_style': teaching_style,
                'speed': self._map_speed_to_elevenlabs(voice_speed)
            },
            'rachel': {
                'voice_id': '21m00Tcm4TlvDq8ikWAM',
                'teaching_style': teaching_style,
                'speed': self._map_speed_to_elevenlabs(voice_speed)
            }
        }
        
        return voice_configs.get(selected_voice, voice_configs['alice'])
    
    def _map_teaching_style_to_voice(self, teaching_style: str) -> float:
        """Map teaching style to ElevenLabs style value"""
        voice_styles = {
            "Academic": 0.4,
            "Professional": 0.2,
            "Story telling": 0.7,
            "Friendly": 0.9
        }
        return voice_styles.get(teaching_style, 0.2)
    
    def _map_speed_to_elevenlabs(self, speed: str) -> float:
        """Map speaking speed to ElevenLabs speaking_rate"""
        speaking_speeds = {
            "slow": 0.3,
            "Slow": 0.3,
            "normal": 1.0,
            "Normal": 1.0,
            "fast": 1.8,
            "Fast": 1.8
        }
        return speaking_speeds.get(speed, 1.0)
    
    def _clean_narration_for_tts(self, narration_script: str) -> str:
        """Clean narration script for optimal ElevenLabs TTS synthesis"""
        import re
        
        # Remove markdown and formatting
        clean_text = re.sub(r'\*\*(.*?)\*\*', r'\1', narration_script)  # Remove **bold**
        clean_text = re.sub(r'\*(.*?)\*', r'\1', clean_text)  # Remove *italic*
        clean_text = re.sub(r'`(.*?)`', r'\1', clean_text)  # Remove `code`
        
        # Remove special characters that might cause ElevenLabs TTS issues
        clean_text = re.sub(r'[^\w\s.,!?;:()\-"\']', ' ', clean_text)
        
        # Clean up spacing and punctuation
        clean_text = re.sub(r'\s+', ' ', clean_text)  # Multiple spaces to single
        clean_text = re.sub(r'\n+', ' ', clean_text)  # Newlines to spaces
        
        clean_text = re.sub(r'\?\s*\.', '?', clean_text)  # "? ." or "?." -> "?"
        clean_text = re.sub(r'\?\s*\?+', '?', clean_text)  # "??" or "? ?" -> "?"
        clean_text = re.sub(r'\!\s*\.', '!', clean_text)  # "! ." -> "!"
        clean_text = re.sub(r'\!\s*\!+', '!', clean_text)  # "!!" -> "!"
        clean_text = re.sub(r'\.\s*\.+', '.', clean_text) 

        # Ensure proper sentence ending
        clean_text = clean_text.strip()
        if not clean_text.endswith(('.', '!', '?')):
            clean_text += '.'
            
        # Add natural pauses for better flow
        clean_text = re.sub(r'([.!?])\s*', r'\1 ', clean_text)  # Pause after sentences
        clean_text = re.sub(r'([,;])\s*', r'\1 ', clean_text)  # Pause after commas

        # Replace groups of capital letters (2 or more) with their spoken equivalents
        def replace_acronym(match):
            acronym = match.group(0)
            spoken = []
            for letter in acronym:
                spoken.append(self.alphabet_pronunciations.get(letter, letter.lower()))
            return ' '.join(spoken) 

        # clean_text = re.sub(r'\b([A-Z]{2,})\b', replace_acronym, clean_text)
        
        return clean_text.strip()
    
    def _generate_tts_audio(self, text: str, slide_number: int, audio_dir: Path, voice_config: Dict[str, Any]) -> Path:
        """Generate audio using ElevenLabs TTS with specified voice configuration"""
        mp3_path = audio_dir / f"slide_{slide_number:02d}.mp3"
        
        try:
            if not self.elevenlabs_client:
                logger.error("ElevenLabs client not initialized")
                raise Exception("ElevenLabs client not available")
            
            # Generate audio using ElevenLabs
            audio_data = self.elevenlabs_client.text_to_speech.convert(
                text=text,
                voice_id=voice_config['voice_id'],
                model_id="eleven_multilingual_v2",
                output_format="mp3_44100_128",
                voice_settings={
                    "stability": 0.5,
                    "style": self._map_teaching_style_to_voice(voice_config['teaching_style']),
                    "speaking_rate": voice_config['speed']
                }
            )
            
            # Save audio data to file (ElevenLabs returns a generator)
            with open(mp3_path, 'wb') as f:
                for chunk in audio_data:
                    f.write(chunk)
                
            logger.info(f"Generated ElevenLabs audio for slide {slide_number}: {mp3_path}")
            return mp3_path
            
        except Exception as e:
            logger.error(f"ElevenLabs TTS generation failed: {e}")
            raise
    
    def _convert_audio_to_mp3(self, wav_path: Path, mp3_path: Path):
        """Convert WAV to MP3 using FFmpeg"""
        try:
            cmd = [
                'ffmpeg', '-y',
                '-i', str(wav_path),
                '-codec:a', 'libmp3lame',
                '-b:a', '192k',
                '-ar', '44100',
                str(mp3_path)
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
            
            if result.returncode != 0:
                logger.warning(f"Audio conversion failed: {result.stderr}")
                # If conversion fails, keep WAV file with MP3 extension
                import shutil
                if wav_path.exists():
                    shutil.move(str(wav_path), str(mp3_path.with_suffix('.wav')))
                
        except Exception as e:
            logger.error(f"Error converting audio: {e}")
            # If conversion fails, keep WAV file
            try:
                import shutil
                if wav_path.exists():
                    shutil.move(str(wav_path), str(mp3_path.with_suffix('.wav')))
            except Exception as move_error:
                logger.error(f"Could not move audio file: {move_error}")
        
    def _create_silent_audio_for_slide(self, slide_data: Dict[str, Any], audio_dir: Path) -> Path:
        """Create silent audio file as fallback"""
        try:
            duration = int(slide_data['duration'])
            audio_path = audio_dir / f"slide_{slide_data['slide_number']:02d}.mp3"
            
            # Create silence using ffmpeg
            cmd = [
                'ffmpeg', '-f', 'lavfi', '-i', f'anullsrc=duration={duration}:sample_rate=44100',
                '-c:a', 'mp3', '-y', str(audio_path)
            ]
            
            subprocess.run(cmd, check=True, capture_output=True, timeout=300)
            logger.info(f"   🔇 Created silent audio: {audio_path.name}")
            return audio_path
            
        except Exception as e:
            logger.error(f"Could not create silent audio: {e}")
            raise

    def _debug_audio_file(self, audio_path: str) -> Dict[str, Any]:
        """Debug audio file properties"""
        try:
            cmd = [
                'ffprobe', '-v', 'quiet', '-print_format', 'json',
                '-show_format', '-show_streams', str(audio_path)
            ]
            result = subprocess.run(cmd, capture_output=True, text=True, check=True)
            info = json.loads(result.stdout)
            
            audio_stream = None
            for stream in info.get('streams', []):
                if stream.get('codec_type') == 'audio':
                    audio_stream = stream
                    break
            
            debug_info = {
                'file_exists': Path(audio_path).exists(),
                'file_size': Path(audio_path).stat().st_size if Path(audio_path).exists() else 0,
                'duration': float(info.get('format', {}).get('duration', 0)),
                'codec': audio_stream.get('codec_name') if audio_stream else None,
                'sample_rate': audio_stream.get('sample_rate') if audio_stream else None,
                'channels': audio_stream.get('channels') if audio_stream else None,
                'bitrate': info.get('format', {}).get('bit_rate')
            }
            
            logger.info(f"🔍 Audio debug for {Path(audio_path).name}: {debug_info}")
            return debug_info
            
        except Exception as e:
            logger.error(f"❌ Audio debug failed for {audio_path}: {e}")
            return {'error': str(e)}

    # =============================================================================
    # PowerPoint and Video Assembly
    # =============================================================================

    def _create_educational_ppt(self, slides: List[Dict[str, Any]], project_dir: Path) -> Path:
        """
        Create educational PowerPoint presentation with the specified format:
        
        ——————————————————————————————————————————————————————————————————————————————————————————————————
                                  Title   
        Content                         image/Video
        Key_points
        ——————————————————————————————————————————————————————————————————————————————————————————————————
        """
        logger.info("Creating educational PowerPoint presentation...")
        
        try:
            prs = Presentation()

            # Set slide size to widescreen (16:9)
            prs.slide_width = Inches(16)
            prs.slide_height = Inches(9)
            audio_dir = project_dir / "audio"

            # Get user's font preferences
            ppt_font_sizes = self._get_ppt_font_sizes()
            ppt_font_name = self._get_ppt_font_name()

            for slide_data in slides:
                logger.info(f"   Creating PPT slide {slide_data['slide_number']}: {slide_data['title']}")
                
                # Add slide with blank layout
                slide_layout = prs.slide_layouts[6]  # Blank layout
                ppt_slide = prs.slides.add_slide(slide_layout)

                # Get audio duration for this slide
                audio_path = audio_dir / f"slide_{slide_data['slide_number']:02d}.mp3"
                slide_duration = 60.0  # Default duration
                if audio_path.exists():
                    try:
                        slide_duration = get_audio_duration(str(audio_path))
                        slide_data['duration'] = slide_duration
                        logger.info(f"     🎵 Audio duration: {slide_duration:.1f}s")
                    except Exception as e:
                        logger.warning(f"Could not get audio duration: {e}")

                # 1. Add Title (centered at top)
                title_box = ppt_slide.shapes.add_textbox(
                    Inches(1), Inches(0.5), Inches(14), Inches(1.2))
                title_frame = title_box.text_frame
                title_frame.text = slide_data['title']
                title_paragraph = title_frame.paragraphs[0]
                title_paragraph.font.size = Pt(ppt_font_sizes['title'])
                title_paragraph.font.name = ppt_font_name
                title_paragraph.font.bold = True
                title_paragraph.font.color.rgb = RGBColor(44, 62, 80)  # Dark blue
                title_paragraph.alignment = PP_ALIGN.CENTER

                # 2. Add Content (left side)
                content_box = ppt_slide.shapes.add_textbox(
                    Inches(0.5), Inches(2), Inches(7.5), Inches(2.5))
                content_frame = content_box.text_frame
                content_frame.word_wrap = True
                content_frame.margin_left = Inches(0.2)
                content_frame.margin_top = Inches(0.1)
                
                # Add main content
                content_paragraph = content_frame.paragraphs[0]
                content_paragraph.text = slide_data['content']
                content_paragraph.font.size = Pt(ppt_font_sizes['content'])
                content_paragraph.font.name = ppt_font_name
                content_paragraph.font.color.rgb = RGBColor(52, 73, 94)
                content_paragraph.line_spacing = 1.2

                # 3. Add Key Points (left side, positioned higher for better centering)
                key_points_box = ppt_slide.shapes.add_textbox(
                    Inches(0.5), Inches(4.8), Inches(7.5), Inches(3.0))
                key_points_frame = key_points_box.text_frame
                key_points_frame.word_wrap = True
                key_points_frame.margin_left = Inches(0.2)
                
                # Add key points title
                key_title_p = key_points_frame.paragraphs[0]
                key_title_p.text = "Key Points:"
                key_title_p.font.size = Pt(ppt_font_sizes['key_header'])
                key_title_p.font.name = ppt_font_name
                key_title_p.font.bold = True
                key_title_p.font.color.rgb = RGBColor(44, 62, 80)
                
                # Add bullet points with proper bullet formatting
                for point in slide_data['key_points']:
                    p = key_points_frame.add_paragraph()
                    p.text = f"• {point}"  # Use bullet character that renders consistently
                    p.font.size = Pt(ppt_font_sizes['key_points'])
                    p.font.name = ppt_font_name
                    p.font.color.rgb = RGBColor(52, 73, 94)
                    p.space_after = Pt(6)  # Increased spacing
                    p.level = 0

                # 4. Add Image/Video (right side)
                visual_added = False

                # Handle video slides with enhanced thumbnails
                if slide_data.get('has_video', False) and slide_data.get('video_path'):
                    try:
                        video_path = Path(slide_data['video_path'])
                        if video_path.exists():
                            # Embed the actual video file into the slide
                            ppt_slide.shapes.add_movie(
                                str(video_path),
                                Inches(8.1), Inches(1.9),
                                width=Inches(7.7), height=Inches(5.6),
                                poster_frame_image=None,
                                mime_type='video/mp4',
                            )
                            # Optionally, add a note below the video
                            note_box = ppt_slide.shapes.add_textbox(
                                Inches(8.5), Inches(6.7), Inches(6.5), Inches(0.8)
                            )
                            note_frame = note_box.text_frame
                            note_frame.text = f"📹 Video: {video_path.name}"
                            note_paragraph = note_frame.paragraphs[0]
                            note_paragraph.font.size = Pt(max(10, ppt_font_sizes['key_points'] - 2))
                            note_paragraph.font.color.rgb = RGBColor(100, 100, 100)
                            note_paragraph.alignment = PP_ALIGN.CENTER

                            visual_added = True
                            logger.info(f"     🎥 Embedded video: {video_path.name}")
                        else:
                            # Fallback to styled placeholder
                            self._add_video_placeholder(ppt_slide, slide_data)
                            visual_added = True
                    except Exception as e:
                        logger.warning(f"Could not process video for slide {slide_data['slide_number']}: {e}")
                        self._add_video_placeholder(ppt_slide, slide_data)
                        visual_added = True

                # If no video, try to add image (existing image code remains the same)
                if not visual_added and slide_data.get('has_image', False) and slide_data.get('image_path'):
                    try:
                        image_path = Path(slide_data['image_path'])
                        if image_path.exists():
                            # Add image to right side with increased size
                            picture = ppt_slide.shapes.add_picture(
                                str(image_path),
                                Inches(8.1),    # left (slightly moved left)
                                Inches(1.9),    # top (slightly moved up)
                                width=Inches(7.7),   # width (increased)
                                height=Inches(5.6)   # height (increased)
                            )
                            visual_added = True
                            logger.info(f"     🖼️ Added image: {image_path.name}")
                            
                    except Exception as e:
                        logger.warning(f"Could not add image to slide {slide_data['slide_number']}: {e}")
                
                # If no visual content, add educational placeholder
                if not visual_added:
                    placeholder = ppt_slide.shapes.add_shape(
                        MSO_SHAPE.ROUNDED_RECTANGLE,
                        Inches(8.1), Inches(1.9), Inches(7.7), Inches(5.6)
                    )
                    placeholder.fill.solid()
                    placeholder.fill.fore_color.rgb = RGBColor(230, 230, 250)  # Light lavender
                    placeholder.line.color.rgb = RGBColor(44, 62, 80)
                    placeholder.line.width = Pt(1)
                    
                    placeholder_frame = placeholder.text_frame
                    placeholder_frame.text = f"Educational\nContent\n\n📚"
                    placeholder_paragraph = placeholder_frame.paragraphs[0]
                    placeholder_paragraph.font.size = Pt(ppt_font_sizes['content'])
                    placeholder_paragraph.font.color.rgb = RGBColor(100, 100, 100)
                    placeholder_paragraph.alignment = PP_ALIGN.CENTER
                    
                    logger.info(f"     🖼️ Added content placeholder")

                # 5. Add Logo if provided
                self._add_logo_to_slide(ppt_slide, project_dir)

                if audio_path.exists():
                    try:
                        # Add audio as a media object (this will work when exported to video)
                        audio_shape = ppt_slide.shapes.add_movie(
                            str(audio_path),
                            Inches(0.1), Inches(8.5),  # Small, bottom-left corner
                            width=Inches(0.5), height=Inches(0.3),
                            poster_frame_image=None,
                            mime_type='audio/mpeg'
                        )
                        # Make audio shape small and positioned out of main content area
                        logger.info(f"     🎵 Embedded audio: {audio_path.name}")
                    except Exception as e:
                        logger.warning(f"Could not embed audio in PowerPoint: {e}")

                logger.info(f"   ✅ Completed PPT slide {slide_data['slide_number']}")

            # Save PowerPoint
            ppt_path = project_dir / "educational_presentation.pptx"
            prs.save(str(ppt_path))

            logger.info(f"✅ Educational PowerPoint saved: {ppt_path}")
            return ppt_path

        except ImportError:
            logger.error("python-pptx not installed. Install with: pip install python-pptx")
            raise
        except Exception as e:
            logger.error(f"Error creating educational PowerPoint: {e}")
            raise

    def _add_video_placeholder(self, ppt_slide, slide_data):
        """Add a styled video placeholder when thumbnail generation fails"""
        video_placeholder = ppt_slide.shapes.add_shape(
            MSO_SHAPE.ROUNDED_RECTANGLE, 
            Inches(8.1), Inches(1.9), Inches(7.7), Inches(5.6)
        )
        video_placeholder.fill.solid()
        video_placeholder.fill.fore_color.rgb = RGBColor(70, 130, 180)
        video_placeholder.line.color.rgb = RGBColor(44, 62, 80)
        video_placeholder.line.width = Pt(2)
        
        # Add enhanced video text with play symbol
        video_text_frame = video_placeholder.text_frame
        video_text_frame.text = "VIDEO CONTENT\n▶️ Click to view external file"
        video_paragraph = video_text_frame.paragraphs[0]
        video_paragraph.font.size = Pt(18)  # Keep this constant for video placeholders
        video_paragraph.font.bold = True
        video_paragraph.font.color.rgb = RGBColor(255, 255, 255)
        video_paragraph.alignment = PP_ALIGN.CENTER
        
        logger.info(f"     🎥 Added styled video placeholder")

    def _save_slides_as_images(self, slides: List[Dict[str, Any]], project_dir: Path):
        """
        Save PowerPoint slides as individual image files
        """
        logger.info("Saving PowerPoint slides as images...")
        
        try:
            # Try to convert PowerPoint to images using LibreOffice
            if self._convert_ppt_to_images_libreoffice(project_dir):
                return
            
            # Fallback: Create images from slide data
            self._create_slide_images_from_data(slides, project_dir)
            
        except Exception as e:
            logger.warning(f"Error saving slides as images: {e}")
            self._create_slide_images_from_data(slides, project_dir)

    def _convert_ppt_to_images_libreoffice(self, project_dir: Path) -> bool:
        """Convert PowerPoint to images using LibreOffice headless mode"""
        try:
            pptx_path = project_dir / "educational_presentation.pptx"
            if not pptx_path.exists():
                return False
                
            slides_dir = project_dir / "slides"
            slides_dir.mkdir(exist_ok=True)
            
            logger.info("   🎯 Converting PowerPoint slides to images via LibreOffice...")
            
            # Try to convert using LibreOffice headless mode
            try:
                cmd = [
                    "libreoffice",
                    "--headless",
                    "--convert-to", "png",
                    "--outdir", str(slides_dir),
                    str(pptx_path)
                ]
                
                result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
                
                if result.returncode == 0:
                    # Rename files to match expected format
                    png_files = list(slides_dir.glob("*.png"))
                    if png_files:
                        for i, png_file in enumerate(sorted(png_files), 1):
                            new_name = slides_dir / f"slide_{i:02d}.png"
                            png_file.rename(new_name)
                            logger.info(f"     ✅ Exported slide {i}: {new_name.name}")
                        
                        logger.info(f"   ✅ Successfully exported {len(png_files)} slides")
                        return True
                    
            except (subprocess.TimeoutExpired, FileNotFoundError):
                logger.info("   ⭐️ LibreOffice not available, falling back to image generation")
                
        except Exception as e:
            logger.warning(f"   ⚠️ LibreOffice export failed: {e}")
            
        return False

    def _create_slide_images_from_data(self, slides: List[Dict[str, Any]], project_dir: Path):
        """Create slide images that exactly match PowerPoint layout"""
        slides_dir = project_dir / "slides"
        slides_dir.mkdir(exist_ok=True)
        
        for slide_data in slides:
            slide_num = slide_data['slide_number']
            slide_path = slides_dir / f"slide_{slide_num:02d}.png"
            
            try:
                # Create slide with exact PowerPoint proportions (16:9 ratio)
                img = Image.new('RGB', (1920, 1080), color=(248, 249, 250))  # Very light gray background
                draw = ImageDraw.Draw(img)
                
                # Load fonts with user-configured style and sizing
                try:
                    font_path = self._get_font_path()
                    font_sizes = self._get_ppt_font_sizes()  # Use same font sizes as PowerPoint
                    
                    if font_path:
                        title_font = ImageFont.truetype(font_path, font_sizes['title'])
                        content_font = ImageFont.truetype(font_path, font_sizes['content'])
                        key_header_font = ImageFont.truetype(font_path, font_sizes['key_header'])
                        key_font = ImageFont.truetype(font_path, font_sizes['key_points'])
                    else:
                        # Create mock fonts with correct sizes for fallback
                        title_font = self._create_fallback_font(font_sizes['title'])
                        content_font = self._create_fallback_font(font_sizes['content'])
                        key_header_font = self._create_fallback_font(font_sizes['key_header'])
                        key_font = self._create_fallback_font(font_sizes['key_points'])
                except Exception as e:
                    logger.warning(f"Could not load custom font, using sized fallback: {e}")
                    title_font = self._create_fallback_font(font_sizes['title'])
                    content_font = self._create_fallback_font(font_sizes['content'])
                    key_header_font = self._create_fallback_font(font_sizes['key_header'])
                    key_font = self._create_fallback_font(font_sizes['key_points'])
                
                # 1. TITLE - Centered at top (matching PowerPoint positioning)
                title_text = slide_data['title']
                title_bbox = draw.textbbox((0, 0), title_text, font=title_font)
                title_width = title_bbox[2] - title_bbox[0]
                title_x = (1920 - title_width) // 2
                title_y = 48  # Convert from PowerPoint 0.5" top (0.5 * 96)
                draw.text((title_x, title_y), title_text, fill=(44, 62, 80), font=title_font)
                
                # 2. CONTENT SECTION - Left side, matching PowerPoint positioning
                content_start_y = 192   # Convert from PowerPoint 2" top (2 * 96 DPI conversion)
                content_left_margin = 48  # Convert from PowerPoint 0.5" left margin  
                content_width = 720     # Convert from PowerPoint 7.5" width
                content_height = 240    # Convert from PowerPoint 2.5" height
                
                # Wrap content text properly to fit in allocated space
                content_text = self._wrap_text_to_width(slide_data['content'], content_width, content_font, draw)
                
                # Draw content with proper line spacing, but constrain to content area
                y_offset = content_start_y
                max_content_y = content_start_y + content_height
                for line in content_text.split('\n'):
                    if line.strip() and y_offset < max_content_y:  # Only draw if within content area
                        draw.text((content_left_margin, y_offset), line, fill=(52, 73, 94), font=content_font)
                        y_offset += 30  # Consistent line spacing
                
                # 3. KEY POINTS SECTION - Fixed positioning to match PowerPoint (4.8" top)
                key_points_start_y = 460  # Convert from PowerPoint 4.8" top (4.8 * 96)
                
                # Draw "Key Points:" header (smaller, matching PowerPoint style)
                draw.text((content_left_margin, key_points_start_y), "Key Points:", 
                        fill=(44, 62, 80), font=key_header_font)
                
                # Draw bullet points with proper indentation and spacing to match PowerPoint
                bullet_y = key_points_start_y + 35  # Slightly closer to header
                bullet_indent = content_left_margin + 15  # Match PowerPoint bullet indentation
                
                for point in slide_data['key_points']:
                    # Wrap long bullet points
                    wrapped_point = self._wrap_text_to_width(f"• {point}", content_width - 20, key_font, draw)
                    
                    for line in wrapped_point.split('\n'):
                        if line.strip():
                            draw.text((bullet_indent, bullet_y), line, fill=(52, 73, 94), font=key_font)
                            bullet_y += 32  # Match PowerPoint 6pt spacing (converted to pixels)
                
                # 4. VISUAL MEDIA - Right side with increased size for better visibility
                media_left = 780     # Slightly moved left for more space
                media_top = 180      # Slightly moved up
                media_width = 740    # Increased width (7.7" equivalent)
                media_height = 540   # Increased height (5.6" equivalent) - maintains ~1.37 aspect ratio
                
                visual_added = False
                
                # Try to add existing image
                if slide_data.get('has_image') and slide_data.get('image_path'):
                    image_path = Path(slide_data['image_path'])
                    if image_path.exists():
                        try:
                            media_img = Image.open(image_path)
                            
                            # Resize to fit media area while maintaining aspect ratio
                            media_img.thumbnail((media_width, media_height), Image.Resampling.LANCZOS)
                            
                            # Center the image in the media area
                            img_w, img_h = media_img.size
                            paste_x = media_left + (media_width - img_w) // 2
                            paste_y = media_top + (media_height - img_h) // 2
                            
                            img.paste(media_img, (paste_x, paste_y))
                            visual_added = True
                        except Exception as e:
                            logger.warning(f"Could not add image to slide {slide_num}: {e}")
                
                # Video placeholder if has_video
                if not visual_added and slide_data.get('has_video'):
                    self._draw_video_placeholder(draw, media_left, media_top, media_width, media_height, key_header_font)
                    visual_added = True
                
                # Default educational placeholder if no media
                if not visual_added:
                    self._draw_educational_placeholder(draw, media_left, media_top, media_width, media_height, 
                                                    content_font, key_header_font)
                
                # Add logo overlay to slide image
                self._add_logo_to_slide_image(img, project_dir)
                
                # Save slide image
                img.save(slide_path, 'PNG', optimize=True, quality=95)
                logger.info(f"   ✅ Created slide image: {slide_path.name}")
                
            except Exception as e:
                logger.error(f"Failed to create slide image {slide_num}: {e}")

    def _create_fallback_font(self, size: int):
        """Create a fallback font with proper sizing"""
        # Try common system fonts with the specified size
        fallback_fonts = [
            'DejaVuSans.ttf',
            '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
            '/System/Library/Fonts/Arial.ttf',  # macOS
            'arial.ttf',  # Windows
            'Arial.ttf'
        ]
        
        for font_file in fallback_fonts:
            try:
                return ImageFont.truetype(font_file, size)
            except OSError:
                continue
        
        # Final fallback to default font
        logger.warning(f"Using default font for size {size} - layout may not match PowerPoint exactly")
        return ImageFont.load_default()

    def _get_font_path(self) -> str:
        """Get font file path based on user's font style selection"""
        font_style = self.config.get('fontStyle', 'Sans-serif (Modern)')
        logger.info(f"Config fontStyle value: {font_style} (from config: {self.config.get('fontStyle', 'NOT_FOUND')})")
        
        # Map font styles to system font files with better Docker container compatibility
        font_mapping = {
            'Sans-serif (Modern)': ['DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'arial.ttf', 'Arial.ttf'],
            'Serif (Traditional)': ['DejaVuSerif.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', 'times.ttf', 'Times.ttf'],
            'Roboto (Clean)': ['DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'arial.ttf', 'Arial.ttf'],
            'Open Sans (Friendly)': ['DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'arial.ttf', 'Arial.ttf'],
            'Montserrat (Bold)': ['DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'arialbd.ttf', 'ArialBd.ttf'],
            'Lato (Professional)': ['DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'arial.ttf', 'Arial.ttf'],
            'Poppins (Rounded)': ['DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'arial.ttf', 'Arial.ttf']
        }
        
        font_candidates = font_mapping.get(font_style, ['arial.ttf', 'Arial.ttf'])
        
        # Try each font candidate until we find one that works
        for font_file in font_candidates:
            try:
                # Test if the font can be loaded
                ImageFont.truetype(font_file, 12)
                logger.info(f"Using font: {font_file} for style: {font_style}")
                return font_file
            except OSError:
                continue
        
        # If no fonts work, log warning and return None to trigger fallback
        logger.warning(f"Could not find any suitable font for style: {font_style}, will use default font")
        return None

    def _get_font_sizes(self) -> Dict[str, int]:
        """Get font sizes based on user's text size selection"""
        text_size = self.config.get('textSize', 'Medium')
        
        # Base font sizes for slide images
        base_sizes = {
            'Small': {'title': 36, 'content': 16, 'key_header': 22, 'key_points': 14},
            'Medium': {'title': 48, 'content': 20, 'key_header': 28, 'key_points': 18},
            'Large': {'title': 60, 'content': 24, 'key_header': 34, 'key_points': 22},
            'Extra Large': {'title': 72, 'content': 28, 'key_header': 40, 'key_points': 26}
        }
        
        sizes = base_sizes.get(text_size, base_sizes['Medium'])
        logger.info(f"Using font sizes: {sizes} for text size: {text_size}")
        return sizes

    def _get_ppt_font_sizes(self) -> Dict[str, int]:
        """Get font sizes for PowerPoint based on user's text size selection"""
        text_size = self.config.get('textSize', 'Medium')
        
        # Font sizes optimized for PowerPoint presentations (increased for better readability)
        ppt_sizes = {
            'Small': {'title': 36, 'content': 18, 'key_header': 20, 'key_points': 16},
            'Medium': {'title': 44, 'content': 22, 'key_header': 24, 'key_points': 20},
            'Large': {'title': 52, 'content': 26, 'key_header': 28, 'key_points': 24},
            'Extra Large': {'title': 60, 'content': 30, 'key_header': 32, 'key_points': 28}
        }
        
        sizes = ppt_sizes.get(text_size, ppt_sizes['Medium'])
        logger.info(f"Using PPT font sizes: {sizes} for text size: {text_size}")
        return sizes

    def _get_ppt_font_name(self) -> str:
        """Get PowerPoint font name based on user's font style selection"""
        font_style = self.config.get('fontStyle', 'Sans-serif (Modern)')
        
        # Map font styles to PowerPoint-compatible font names
        ppt_font_mapping = {
            'Sans-serif (Modern)': 'Calibri',
            'Serif (Traditional)': 'Times New Roman',
            'Roboto (Clean)': 'Arial',
            'Open Sans (Friendly)': 'Arial',
            'Montserrat (Bold)': 'Arial Black',
            'Lato (Professional)': 'Arial',
            'Poppins (Rounded)': 'Arial'
        }
        
        font_name = ppt_font_mapping.get(font_style, 'Calibri')
        logger.info(f"Using PPT font: {font_name} for style: {font_style}")
        return font_name

    def _get_background_music_path(self) -> str:
        """Get background music file path based on user's selection"""
        selected_music = self.preferences.get('selectedMusic', 'none')
        music_volume = self.preferences.get('musicVolume', 'Medium')
        
        logger.info(f"Background music selection: {selected_music} at {music_volume} volume")
        
        if selected_music == 'none':
            return None
            
        # Map music selections to actual files
        music_files = {
            'ambient_calm': 'ambient_calm.mp3',
            'upbeat_learning': 'upbeat_learning.mp3', 
            'focus_flow': 'focus_flow.mp3'
        }
        
        music_filename = music_files.get(selected_music)
        if not music_filename:
            logger.warning(f"Unknown music selection: {selected_music}")
            return None
            
        music_path = Path(__file__).parent / "background-music" / music_filename
        
        if not music_path.exists():
            logger.warning(f"Background music file not found: {music_path}")
            return None
            
        logger.info(f"Using background music: {music_path}")
        return str(music_path)

    def _get_music_volume_level(self) -> float:
        """Get background music volume level as a float (0.0 to 1.0)"""
        music_volume = self.preferences.get('musicVolume', 'Medium')
        
        volume_mapping = {
            'Low': 0.1,
            'Medium': 0.3, 
            'High': 0.6
        }
        
        volume = volume_mapping.get(music_volume, 0.4)
        logger.info(f"Music volume level: {volume} ({music_volume})")
        return volume

    def _add_logo_to_slide(self, ppt_slide, project_dir: Path):
        """Add logo to PowerPoint slide based on user preferences"""
        try:
            logo_position = self.preferences.get('logoPosition', 'None')
            logo_size = self.preferences.get('logoSize', 'Small')
            
            if logo_position == 'None':
                return
                
            # Check if logo file exists
            logo_path = project_dir / "logo.png"
            if not logo_path.exists():
                logger.info("No logo file found, skipping logo addition")
                return
            
            # Get logo image dimensions to preserve aspect ratio
            from PIL import Image
            try:
                with Image.open(logo_path) as img:
                    original_width, original_height = img.size
                    aspect_ratio = original_width / original_height
            except Exception as e:
                logger.warning(f"Could not get logo dimensions, using default aspect ratio: {e}")
                aspect_ratio = 1.0  # Default to square
            
            # Define base widths for different sizes
            size_base_widths = {
                'Small': 1.5,
                'Medium': 2.0,
                'Large': 2.5
            }
            
            # Calculate dimensions preserving aspect ratio
            base_width = size_base_widths.get(logo_size, 1.5)
            logo_width = Inches(base_width)
            logo_height = Inches(base_width / aspect_ratio)
            
            # Store actual dimensions for positioning calculations
            logo_dimensions = {
                'width': base_width,
                'height': base_width / aspect_ratio
            }
            
            # Define position mappings (slide is 16" x 9")
            position_mapping = {
                'Top Right': {'left': 16 - logo_dimensions['width'] - 0.3, 'top': 0.3},
                'Top Left': {'left': 0.3, 'top': 0.3},
                'Bottom Right': {'left': 16 - logo_dimensions['width'] - 0.3, 'top': 9 - logo_dimensions['height'] - 0.3},
                'Bottom Left': {'left': 0.3, 'top': 9 - logo_dimensions['height'] - 0.3},
                'Center Top': {'left': (16 - logo_dimensions['width']) / 2, 'top': 0.3},
                'Center Bottom': {'left': (16 - logo_dimensions['width']) / 2, 'top': 9 - logo_dimensions['height'] - 0.3}
            }
            
            if logo_position not in position_mapping:
                logger.warning(f"Unknown logo position: {logo_position}")
                return
                
            position = position_mapping[logo_position]
            
            # Add logo to slide
            logo_picture = ppt_slide.shapes.add_picture(
                str(logo_path),
                Inches(position['left']),
                Inches(position['top']),
                width=logo_width,
                height=logo_height
            )
            
            logger.info(f"     🏷️ Added logo at {logo_position} position ({logo_size} size)")
            
        except Exception as e:
            logger.warning(f"Could not add logo to slide: {e}")

    def _setup_logo(self, project_dir: Path):
        """Setup logo file in project directory if provided"""
        try:
            # Check if logo is provided
            has_logo = self.preferences.get('hasLogo', False)
            if not has_logo:
                logger.info("No logo file provided")
                return
                
            # Get temporary logo path
            temp_logo_path_str = self.preferences.get('logoTempPath')
            if not temp_logo_path_str:
                logger.warning("Logo flag set but no temp path provided")
                return
                
            temp_logo_path = Path(temp_logo_path_str)
            if temp_logo_path.exists():
                # Copy logo to project directory
                target_logo_path = project_dir / "logo.png"
                import shutil
                shutil.copy2(temp_logo_path, target_logo_path)
                logger.info(f"✅ Logo copied to project directory: {target_logo_path}")
                
                # Clean up temporary file
                try:
                    temp_logo_path.unlink()
                    logger.info(f"🗑️ Cleaned up temporary logo file")
                except:
                    pass  # Don't fail if cleanup fails
                    
            else:
                logger.warning(f"Temporary logo file not found at: {temp_logo_path}")
            
        except Exception as e:
            logger.warning(f"Logo setup failed: {e}")

    def _add_logo_to_slide_image(self, slide_img: Image.Image, project_dir: Path):
        """Add logo overlay to slide image for video generation"""
        try:
            logo_position = self.preferences.get('logoPosition', 'None')
            logo_size = self.preferences.get('logoSize', 'Small')
            
            if logo_position == 'None':
                return
                
            # Check if logo file exists
            logo_path = project_dir / "logo.png"
            if not logo_path.exists():
                return
            
            # Load and resize logo
            with Image.open(logo_path) as logo_img:
                # Convert to RGBA to handle transparency
                logo_img = logo_img.convert('RGBA')
                
                # Get slide dimensions (1920x1080)
                slide_width, slide_height = slide_img.size
                
                # Define base widths for different sizes (proportional to slide size)
                size_base_widths = {
                    'Small': int(slide_width * 0.078),   # ~150px for 1920px slide
                    'Medium': int(slide_width * 0.104),  # ~200px for 1920px slide  
                    'Large': int(slide_width * 0.130)    # ~250px for 1920px slide
                }
                
                # Calculate dimensions preserving aspect ratio
                base_width = size_base_widths.get(logo_size, size_base_widths['Small'])
                original_width, original_height = logo_img.size
                aspect_ratio = original_width / original_height
                
                logo_width = base_width
                logo_height = int(base_width / aspect_ratio)
                
                # Resize logo
                logo_img = logo_img.resize((logo_width, logo_height), Image.Resampling.LANCZOS)
                
                # Define position mappings
                margin = 30  # Margin from edges
                position_mapping = {
                    'Top Right': {
                        'x': slide_width - logo_width - margin,
                        'y': margin
                    },
                    'Top Left': {
                        'x': margin,
                        'y': margin
                    },
                    'Bottom Right': {
                        'x': slide_width - logo_width - margin,
                        'y': slide_height - logo_height - margin
                    },
                    'Bottom Left': {
                        'x': margin,
                        'y': slide_height - logo_height - margin
                    },
                    'Center Top': {
                        'x': (slide_width - logo_width) // 2,
                        'y': margin
                    },
                    'Center Bottom': {
                        'x': (slide_width - logo_width) // 2,
                        'y': slide_height - logo_height - margin
                    }
                }
                
                if logo_position not in position_mapping:
                    logger.warning(f"Unknown logo position: {logo_position}")
                    return
                    
                position = position_mapping[logo_position]
                
                # Paste logo onto slide image (handles transparency)
                slide_img.paste(logo_img, (position['x'], position['y']), logo_img)
                
                logger.info(f"     🏷️ Added logo to slide image at {logo_position} position ({logo_size} size)")
                
        except Exception as e:
            logger.warning(f"Could not add logo to slide image: {e}")

    def _wrap_text_to_width(self, text: str, max_width: int, font, draw) -> str:
        """Wrap text to fit within specified pixel width"""
        words = text.split()
        lines = []
        current_line = ""
        
        for word in words:
            test_line = current_line + (" " if current_line else "") + word
            bbox = draw.textbbox((0, 0), test_line, font=font)
            line_width = bbox[2] - bbox[0]
            
            if line_width <= max_width:
                current_line = test_line
            else:
                if current_line:
                    lines.append(current_line)
                    current_line = word
                else:
                    # Single word is too long, just add it
                    lines.append(word)
                    current_line = ""
        
        if current_line:
            lines.append(current_line)
        
        return '\n'.join(lines)

    def _draw_video_placeholder(self, draw, x, y, width, height, font):
        """Draw video placeholder matching PowerPoint style"""
        # Draw border rectangle
        draw.rectangle([x, y, x + width, y + height], 
                    outline=(70, 130, 180), width=3, fill=(230, 240, 250))
        
        # Add video icon and text
        center_x = x + width // 2
        center_y = y + height // 2
        
        # Draw play triangle
        triangle_size = 40
        triangle = [
            (center_x - triangle_size, center_y - triangle_size),
            (center_x - triangle_size, center_y + triangle_size),
            (center_x + triangle_size, center_y)
        ]
        draw.polygon(triangle, fill=(70, 130, 180))
        
        # Add "VIDEO CONTENT" text
        text_bbox = draw.textbbox((0, 0), "VIDEO CONTENT", font=font)
        text_width = text_bbox[2] - text_bbox[0]
        draw.text((center_x - text_width // 2, center_y + 60), 
                "VIDEO CONTENT", fill=(70, 130, 180), font=font)

    def _draw_educational_placeholder(self, draw, x, y, width, height, content_font, header_font):
        """Draw educational placeholder matching PowerPoint style"""
        # Draw subtle border
        draw.rectangle([x, y, x + width, y + height], 
                    outline=(200, 200, 200), width=2, fill=(250, 250, 250))
        
        # Add educational icon (book emoji simulation)
        center_x = x + width // 2
        center_y = y + height // 2
        
        # Draw book shape
        book_width = 80
        book_height = 60
        draw.rectangle([center_x - book_width//2, center_y - book_height//2, 
                    center_x + book_width//2, center_y + book_height//2], 
                    fill=(100, 150, 200), outline=(70, 130, 180), width=2)
        
        # Add lines to simulate pages
        for i in range(3):
            y_line = center_y - 15 + (i * 10)
            draw.line([center_x - 25, y_line, center_x + 25, y_line], 
                    fill=(255, 255, 255), width=2)
        
        # Add "Educational Content" text
        text_bbox = draw.textbbox((0, 0), "Educational Content", font=content_font)
        text_width = text_bbox[2] - text_bbox[0]
        draw.text((center_x - text_width // 2, center_y + 50), 
                "Educational Content", fill=(100, 100, 100), font=content_font)

    def _assemble_final_video(self, slides: List[Dict[str, Any]], project_dir: Path) -> Path:
        """
        Assemble final educational video by creating individual slide videos and concatenating
        """
        logger.info("Assembling final educational video...")
        video_path = project_dir / "final_video.mp4"
        
        # Step 1: Save slides as images
        self._save_slides_as_images(slides, project_dir)
        
        # Step 2: Create individual slide videos with audio
        if self._create_individual_slide_videos(slides, project_dir):
            # Step 3: Concatenate all slide videos
            temp_video_path = project_dir / "temp_final_video.mp4"
            if self._concatenate_slide_videos(slides, project_dir, temp_video_path):
                # Step 4: Add background music if selected
                if self._add_background_music(temp_video_path, video_path):
                    # Remove temporary video file
                    try:
                        temp_video_path.unlink()
                    except:
                        pass
                    return video_path
                else:
                    # If background music fails, use the video without music
                    try:
                        temp_video_path.rename(video_path)
                    except:
                        pass
                    return video_path
        
        # Fallback: Create basic video
        logger.warning("Main assembly failed, creating fallback video")
        return self._create_basic_slideshow(slides, project_dir)

    def _create_individual_slide_videos(self, slides: List[Dict[str, Any]], project_dir: Path) -> bool:
        """Create individual MP4 videos for each slide with proper audio sync"""
        logger.info("Creating individual slide videos with audio...")
        
        slides_dir = project_dir / "slides"
        audio_dir = project_dir / "audio"
        temp_videos_dir = project_dir / "temp_videos"
        temp_videos_dir.mkdir(exist_ok=True)
        
        success_count = 0
        
        for slide_data in slides:
            slide_num = slide_data['slide_number']
            
            # Find slide image
            slide_image = slides_dir / f"slide_{slide_num:02d}.png"
            if not slide_image.exists():
                logger.warning(f"Slide image not found: {slide_image}")
                continue
            
            # Find audio file
            audio_file = None
            if slide_data.get('audio_path'):
                audio_file = Path(slide_data['audio_path'])
            else:
                # Try standard audio location
                audio_file = audio_dir / f"slide_{slide_num:02d}.mp3"
            
            if not audio_file or not audio_file.exists():
                logger.warning(f"Audio file not found for slide {slide_num}")
                continue
            
            # Create video for this slide
            temp_video = temp_videos_dir / f"slide_{slide_num:02d}.mp4"
            
            try:
                # Get audio duration
                audio_duration = get_audio_duration(str(audio_file))
                slide_data['duration'] = audio_duration  # Update slide duration
                
                # Create video with static image and audio
                cmd = [
                    'ffmpeg', '-y',
                    '-loop', '1',
                    '-i', str(slide_image),
                    '-i', str(audio_file),
                    '-c:v', 'libx264',
                    '-tune', 'stillimage',
                    '-c:a', 'aac',
                    '-b:a', '128k',
                    '-t', str(audio_duration),
                    '-pix_fmt', 'yuv420p',
                    '-movflags', '+faststart',
                    str(temp_video)
                ]
                
                result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
                
                if result.returncode == 0:
                    logger.info(f"   ✅ Created slide video {slide_num} ({audio_duration:.1f}s)")
                    success_count += 1
                else:
                    logger.error(f"   ❌ Failed to create slide video {slide_num}: {result.stderr}")
                    
            except Exception as e:
                logger.error(f"Error creating video for slide {slide_num}: {e}")
        
        logger.info(f"📊 Successfully created {success_count}/{len(slides)} slide videos")
        return success_count > 0

    def _concatenate_slide_videos(self, slides: List[Dict[str, Any]], project_dir: Path, output_path: Path) -> bool:
        """Concatenate individual slide videos into final video"""
        logger.info("🔗 Concatenating slide videos...")
        
        temp_videos_dir = project_dir / "temp_videos"
        
        # Create list of video files in correct order
        video_files = []
        for slide_data in slides:
            slide_num = slide_data['slide_number']
            temp_video = temp_videos_dir / f"slide_{slide_num:02d}.mp4"
            if temp_video.exists():
                video_files.append(temp_video)
        
        if not video_files:
            logger.error("No slide videos found for concatenation")
            return False
        
        # Create concat file for FFmpeg
        concat_file = project_dir / "concat_list.txt"
        try:
            with open(concat_file, 'w') as f:
                for video_file in video_files:
                    f.write(f"file '{video_file.resolve()}'\n")
            
            # Concatenate videos
            cmd = [
                'ffmpeg', '-y',
                '-f', 'concat',
                '-safe', '0',
                '-i', str(concat_file),
                '-c', 'copy',
                str(output_path)
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
            
            if result.returncode == 0:
                logger.info(f"✅ Final video created: {output_path}")
                
                # Cleanup temporary files
                for video_file in video_files:
                    video_file.unlink(missing_ok=True)
                temp_videos_dir.rmdir()
                concat_file.unlink(missing_ok=True)
                
                return True
            else:
                logger.error(f"Video concatenation failed: {result.stderr}")
                return False
                
        except Exception as e:
            logger.error(f"Error during concatenation: {e}")
            return False

    def _add_background_music(self, input_video_path: Path, output_video_path: Path) -> bool:
        """Add background music to the final video"""
        try:
            # Get background music path
            music_path = self._get_background_music_path()
            if not music_path:
                logger.info("No background music selected, skipping music addition")
                # Copy the input video to output path
                import shutil
                shutil.copy2(input_video_path, output_video_path)
                return True
            
            # Get music volume level
            volume_level = self._get_music_volume_level()
            
            logger.info(f"Adding background music: {music_path} at volume {volume_level}")
            
            # Get video duration to determine how to handle music
            def get_video_duration(video_path):
                """Get video duration using ffprobe"""
                try:
                    cmd = [
                        'ffprobe', '-v', 'quiet', '-print_format', 'json',
                        '-show_format', str(video_path)
                    ]
                    result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
                    if result.returncode == 0:
                        import json
                        data = json.loads(result.stdout)
                        return float(data['format']['duration'])
                    return None
                except Exception as e:
                    logger.warning(f"Could not get video duration: {e}")
                    return None
            
            video_duration = get_video_duration(input_video_path)
            
            if video_duration:
                # Mix audio: combine narration with background music
                # The music will be looped to match video duration and mixed at lower volume
                cmd = [
                    'ffmpeg', '-y',
                    '-i', str(input_video_path),  # Original video with narration
                    '-stream_loop', '-1',         # Loop the music
                    '-i', str(music_path),        # Background music
                    '-t', str(video_duration),    # Match video duration
                    '-filter_complex', f'[1:a]volume={volume_level}[music];[0:a][music]amix=inputs=2:duration=first:dropout_transition=2[mixed_audio]',
                    '-map', '0:v',                # Keep original video
                    '-map', '[mixed_audio]',      # Use mixed audio
                    '-c:v', 'copy',               # Copy video without re-encoding
                    '-c:a', 'aac',                # Encode audio as AAC
                    '-ac', '2',                   # Stereo audio
                    '-ar', '44100',               # Sample rate
                    str(output_video_path)
                ]
            else:
                # Fallback: simpler approach without duration checking
                cmd = [
                    'ffmpeg', '-y',
                    '-i', str(input_video_path),
                    '-i', str(music_path),
                    '-filter_complex', f'[1:a]volume={volume_level}[music];[0:a][music]amix=inputs=2:duration=first[mixed_audio]',
                    '-map', '0:v',
                    '-map', '[mixed_audio]',
                    '-c:v', 'copy',
                    '-c:a', 'aac',
                    '-shortest',  # Stop when shortest input ends
                    str(output_video_path)
                ]
            
            logger.info(f"Executing music mixing command: {' '.join(cmd)}")
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
            
            if result.returncode == 0:
                # Verify output file exists and has reasonable size
                if output_video_path.exists() and output_video_path.stat().st_size > 1000:
                    logger.info("✅ Background music added successfully")
                    logger.info(f"   📁 Output file: {output_video_path} ({output_video_path.stat().st_size / 1024 / 1024:.1f} MB)")
                    return True
                else:
                    logger.error("❌ Background music mixing failed - output file missing or too small")
                    import shutil
                    shutil.copy2(input_video_path, output_video_path)
                    return False
            else:
                logger.error(f"❌ Background music mixing failed: {result.stderr}")
                logger.error(f"   FFmpeg stdout: {result.stdout}")
                # Fallback: copy original video
                import shutil
                shutil.copy2(input_video_path, output_video_path)
                return False
                
        except Exception as e:
            logger.error(f"Error adding background music: {e}")
            # Fallback: copy original video
            try:
                import shutil
                shutil.copy2(input_video_path, output_video_path)
            except:
                pass
            return False

    def _create_basic_slideshow(self, slides: List[Dict[str, Any]], project_dir: Path) -> Path:
        """Last resort: create a basic slideshow video"""
        try:
            video_path = project_dir / "final_video.mp4"
            images_dir = project_dir / "images"
            audio_dir = project_dir / "audio"
            
            # Find available images and audio
            image_files = list(images_dir.glob("slide_*.png"))
            audio_files = list(audio_dir.glob("slide_*.mp3"))
            
            # Try to create audio concatenation if audio files exist
            combined_audio = None
            if audio_files:
                logger.info(f"   Found {len(audio_files)} audio files, creating combined audio")
                audio_concat_file = project_dir / "basic_audio_concat.txt"
                combined_audio = project_dir / "basic_combined_audio.mp3"
                
                with open(audio_concat_file, 'w') as f:
                    for audio_file in sorted(audio_files):
                        f.write(f"file '{audio_file.resolve()}'\n")
                
                # Create combined audio
                audio_cmd = [
                    'ffmpeg', '-y', '-f', 'concat', '-safe', '0',
                    '-i', str(audio_concat_file), '-c', 'copy',
                    str(combined_audio)
                ]
                
                result = subprocess.run(audio_cmd, capture_output=True, text=True, timeout=60)
                if result.returncode != 0:
                    logger.warning(f"Audio concatenation failed: {result.stderr}")
                    combined_audio = None
                
                # Cleanup
                if audio_concat_file.exists():
                    audio_concat_file.unlink()
            
            if image_files:
                first_image = str(image_files[0])
                # Create slideshow with image and optionally audio
                audio_duration = get_audio_duration(str(combined_audio)) if combined_audio else 60
                if combined_audio:
                    cmd = [
                    'ffmpeg', '-y',
                    '-loop', '1', '-i', first_image,
                    '-i', str(combined_audio),
                    '-c:v', 'libx264',
                    '-tune', 'stillimage',
                    '-c:a', 'aac',
                    '-b:a', '128k',
                    '-t', str(audio_duration),
                    '-pix_fmt', 'yuv420p',
                    '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2',
                    '-movflags', '+faststart',
                    str(video_path)
                ]
                else:
                    cmd = [
                        'ffmpeg', '-y',
                        '-loop', '1', '-i', first_image,
                        '-t', '60', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                        '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2',
                        str(video_path)
                    ]
            else:
                # Create a text-only video
                logger.info("⚠️  No images available, creating text-only video")
                
                if combined_audio:
                    # Text video with audio
                    cmd = [
                        'ffmpeg', '-y',
                        '-f', 'lavfi', '-i', 'color=c=blue:size=1920x1080',
                        '-i', str(combined_audio),
                        '-vf', f"drawtext=text='Educational Video\\nGenerated Successfully':fontsize=48:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2",
                        '-c:v', 'libx264', '-c:a', 'aac',
                        '-shortest', '-pix_fmt', 'yuv420p',
                        str(video_path)
                    ]
                else:
                    # Text video without audio
                    cmd = [
                        'ffmpeg', '-y',
                        '-f', 'lavfi', '-i', 'color=c=blue:size=1920x1080:duration=60',
                        '-vf', f"drawtext=text='Educational Video\\nGenerated Successfully':fontsize=48:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2",
                        '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                        str(video_path)
                    ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=90)
            
            # Cleanup combined audio file if it was created
            if combined_audio and combined_audio.exists():
                combined_audio.unlink()
            
            if result.returncode == 0:
                logger.info(f"✅ Created basic slideshow video: {video_path}")
                if audio_files:
                    logger.info(f"   🎵 Included audio from {len(audio_files)} audio files")
                
                # Add background music if selected
                temp_video_path = project_dir / "temp_basic_video.mp4"
                video_path.rename(temp_video_path)
                
                if self._add_background_music(temp_video_path, video_path):
                    # Remove temporary video file
                    try:
                        temp_video_path.unlink()
                    except:
                        pass
                else:
                    # If background music fails, restore the original video
                    try:
                        temp_video_path.rename(video_path)
                    except:
                        pass
            else:
                logger.error(f"Basic slideshow creation failed: {result.stderr}")
            
            return video_path
            
        except Exception as e:
            logger.error(f"Basic slideshow creation failed: {e}")
            # Return the path anyway for consistency
            return project_dir / "final_video.mp4"

    def _save_educational_metadata(self, script_data: Dict[str, Any], project_dir: Path, topic_prompt: str):
        """Save educational project metadata in the specified JSON format"""
        
        # Create comprehensive metadata following the specified format
        enhanced_metadata = {
            "topic_prompt": topic_prompt,
            "generated_at": script_data.get("generated_at", datetime.now().strftime('%Y-%m-%d')),
            "total_slides": len(script_data['slides']),
            "estimated_total_duration": script_data.get("estimated_total_duration", 420.0),
            "voice_configuration": {
                "selected_voice": self.preferences.get('selectedVoice', 'alice'),
                "voice_speed": self.preferences.get('voiceSpeed', 'Normal'),
                "teaching_style": self.preferences.get('teachingStyle', 'Professional')
            },
            "generation_tools": {
                "script_writer": "DeepSeek API",
                "image_generator": "DALL-E 3", 
                "video_generator": "Gemini VEO V3 (placeholder)",
                "audio_generator": "ElevenLabs TTS"
            },
            "slides": script_data['slides']
        }

        # Save complete metadata as narration.json (following the specified format)
        narration_path = project_dir / "narration.json"
        with open(narration_path, 'w', encoding='utf-8') as f:
            json.dump(enhanced_metadata, f, indent=2, ensure_ascii=False)
            
        # Also save a summary report
        summary_path = project_dir / "generation_report.txt"
        with open(summary_path, 'w', encoding='utf-8') as f:
            f.write(f"EDUCATIONAL VIDEO GENERATION REPORT\n")
            f.write(f"=" * 50 + "\n\n")
            f.write(f"Topic: {topic_prompt}\n")
            f.write(f"Generated: {enhanced_metadata['generated_at']}\n")
            f.write(f"Total Slides: {enhanced_metadata['total_slides']}\n")
            f.write(f"Estimated Duration: {enhanced_metadata['estimated_total_duration']:.1f} seconds\n")
            f.write(f"Selected Voice: {self.preferences.get('selectedVoice', 'alice')}\n")
            f.write(f"Teaching Style: {self.preferences.get('teachingStyle', 'Professional')}\n")
            f.write(f"Voice Speed: {self.preferences.get('voiceSpeed', 'Normal')}\n\n")
            
            f.write("SLIDES OVERVIEW:\n")
            f.write("-" * 20 + "\n")
            for slide in script_data['slides']:
                f.write(f"{slide['slide_number']}. {slide['title']} ({slide['duration']}s)\n")
            
            f.write("\nGENERATED FILES:\n")
            f.write("-" * 20 + "\n")
            f.write("- educational_presentation.pptx (PowerPoint)\n")
            f.write("- final_video.mp4 (Video file)\n")
            f.write("- narration.json (Complete script data)\n")
            f.write("- /images/ (Generated images)\n")
            f.write("- /videos/ (Generated video clips)\n")
            f.write("- /audio/ (Generated audio narration)\n")

        logger.info(f"Saved educational metadata: {narration_path}")
        logger.info(f"Saved generation report: {summary_path}")


# =============================================================================
# Utility Classes and Functions
# =============================================================================

class BatchProcessor:
    """Process multiple topics in batch"""

    def __init__(self, generator: EducationalVideoGenerator):
        self.generator = generator

    def process_topics_from_file(self, topics_file: str) -> List[str]:
        """Process topics from a text file (one topic per line)"""
        results = []

        try:
            with open(topics_file, 'r', encoding='utf-8') as f:
                topics = [line.strip() for line in f if line.strip()]

            logger.info(
                f"📋 Processing {len(topics)} topics from {topics_file}")

            for i, topic in enumerate(topics, 1):
                try:
                    logger.info(
                        f"🚀 Processing topic {i}/{len(topics)}: {topic}")
                    video_path = self.generator.generate_educational_video(topic)
                    results.append(video_path)
                    logger.info(f"✅ Completed {i}/{len(topics)}")

                    # Add delay between generations to avoid rate limits
                    time.sleep(5)

                except Exception as e:
                    logger.error(f"❌ Failed to process '{topic}': {e}")
                    results.append(None)
                    continue

            logger.info(
                f"🎉 Batch processing complete. {len([r for r in results if r])} successful.")
            return results

        except Exception as e:
            logger.error(f"Error in batch processing: {e}")
            return []

    def process_topics_list(self, topics: List[str]) -> List[str]:
        """Process a list of topics"""
        results = []

        logger.info(f"📋 Processing {len(topics)} topics")

        for i, topic in enumerate(topics, 1):
            try:
                logger.info(f"🚀 Processing topic {i}/{len(topics)}: {topic}")
                video_path = self.generator.generate_educational_video(topic)
                results.append(video_path)
                logger.info(f"✅ Completed {i}/{len(topics)}")

                # Add delay between generations
                time.sleep(5)

            except Exception as e:
                logger.error(f"❌ Failed to process '{topic}': {e}")
                results.append(None)
                continue

        return results


class VideoQualityChecker:
    """Check and validate generated video quality"""

    @staticmethod
    def check_video_file(video_path: str) -> Dict[str, Any]:
        """Check video file properties and quality"""
        try:
            import subprocess

            # Get video info using ffprobe
            cmd = [
                'ffprobe', '-v', 'quiet', '-print_format', 'json',
                '-show_format', '-show_streams', video_path
            ]

            result = subprocess.run(cmd, capture_output=True, text=True)

            if result.returncode == 0:
                info = json.loads(result.stdout)

                video_stream = None
                audio_stream = None

                for stream in info.get('streams', []):
                    if stream.get('codec_type') == 'video':
                        video_stream = stream
                    elif stream.get('codec_type') == 'audio':
                        audio_stream = stream

                return {
                    'valid': True,
                    'duration': float(info.get('format', {}).get('duration', 0)),
                    'size_mb': int(info.get('format', {}).get('size', 0)) / (1024 * 1024),
                    'video_codec': video_stream.get('codec_name') if video_stream else None,
                    'audio_codec': audio_stream.get('codec_name') if audio_stream else None,
                    'resolution': f"{video_stream.get('width')}x{video_stream.get('height')}" if video_stream else None,
                    'fps': eval(video_stream.get('r_frame_rate', '0/1')) if video_stream else 0
                }
            else:
                return {'valid': False, 'error': result.stderr}

        except Exception as e:
            return {'valid': False, 'error': str(e)}

    @staticmethod
    def validate_project_structure(project_dir: Path) -> Dict[str, bool]:
        """Validate that all expected files were generated"""
        checks = {
            'has_video': (project_dir / "final_video.mp4").exists(),
            'has_presentation': (project_dir / "educational_presentation.pptx").exists(),
            'has_narration': (project_dir / "narration.json").exists(),
            'has_images': len(list((project_dir / "images").glob("*.png"))) > 0 if (project_dir / "images").exists() else False,
            'has_audio': len(list((project_dir / "audio").glob("*.mp3"))) > 0 if (project_dir / "audio").exists() else False
        }

        return checks


# CLI Interface
def create_cli_interface():
    """Create command-line interface"""
    import argparse

    parser = argparse.ArgumentParser(
        description="🎬 Educational Video Generator - Create educational videos from prompts"
    )

    parser.add_argument(
        'topic',
        help='Topic or question for the educational video (e.g., "What are embeddings?")'
    )

    parser.add_argument(
        '--openai-key',
        required=True,
        help='OpenAI API key for image generation'
    )

    parser.add_argument(
        '--deepseek-key',
        required=True,
        help='DeepSeek API key for script generation'
    )

    parser.add_argument(
        '--output-dir',
        default='./educational_videos_output',
        help='Output directory for generated videos (default: ./educational_videos_output)'
    )

    parser.add_argument(
        '--batch-file',
        help='Process multiple topics from a text file (one per line)'
    )

    parser.add_argument(
        '--check-video',
        help='Check quality of an existing video file'
    )

    parser.add_argument(
        '--voice-type',
        choices=['MALE', 'FEMALE'],
        default='FEMALE',
        help='Voice type for narration (default: FEMALE)'
    )

    parser.add_argument(
        '--voice-emotion',
        choices=['professional', 'enthusiastic', 'warm'],
        default='professional',
        help='Voice emotion for narration (default: professional)'
    )

    return parser


def run_cli():
    """Run the CLI version"""
    parser = create_cli_interface()
    args = parser.parse_args()

    # Configuration from CLI arguments
    config = {
        'openai_api_key': args.openai_key,
        'deepseek_api_key': args.deepseek_key,
        'output_dir': args.output_dir,
        # CLI voice arguments - legacy support
        'selected_voice': getattr(args, 'voice_type', 'alice'),
        'teaching_style': getattr(args, 'voice_emotion', 'Professional')
    }

    # Initialize generator
    generator = EducationalVideoGenerator(config)

    if args.check_video:
        # Check video quality
        quality_info = VideoQualityChecker.check_video_file(args.check_video)
        print(f"📊 Video Quality Report for: {args.check_video}")
        print(json.dumps(quality_info, indent=2))

    elif args.batch_file:
        # Batch processing
        batch_processor = BatchProcessor(generator)
        results = batch_processor.process_topics_from_file(args.batch_file)

        successful = len([r for r in results if r])
        total = len(results)
        print(
            f"🎉 Batch processing complete: {successful}/{total} videos generated successfully")

    else:
        # Single topic processing
        try:
            print(f"🚀 Generating educational video for: {args.topic}")
            video_path = generator.generate_educational_video(args.topic)

            # Validate results
            project_dir = Path(video_path).parent
            validation = VideoQualityChecker.validate_project_structure(
                project_dir)

            print(f"✅ Video generated successfully: {video_path}")
            print(f"📊 Project validation: {validation}")

            # Check video quality
            if validation['has_video']:
                quality_info = VideoQualityChecker.check_video_file(video_path)
                if quality_info['valid']:
                    print(f"🎬 Video duration: {quality_info['duration']:.1f}s")
                    print(f"📏 Resolution: {quality_info['resolution']}")
                    print(f"💾 Size: {quality_info['size_mb']:.1f} MB")

        except Exception as e:
            print(f"❌ Error generating video: {e}")
            return 1

    return 0


def main():
    """Main function to run the educational video generator"""

    # Configuration - prioritize environment variables
    config = {
        'openai_api_key': os.getenv('OPENAI_API_KEY', ''),
        'deepseek_api_key': os.getenv('DEEPSEEK_API_KEY', ''),
        'gemini_api_key': os.getenv('GEMINI_API_KEY', ''),
        'deepseek_base_url': 'https://api.deepseek.com/v1',
        'output_dir': './educational_videos_output',
        # Default voice configuration
        'selected_voice': 'alice',
        'teaching_style': 'Professional'
    }
    
    # Validate required API keys
    if not config['openai_api_key']:
        print("❌ OpenAI API key not found. Set OPENAI_API_KEY environment variable.")
        return
    
    if not config['deepseek_api_key']:
        print("❌ DeepSeek API key not found. Set DEEPSEEK_API_KEY environment variable.")
        return
    
    print("🎧 PROMPT TO EDUCATIONAL VIDEO Generator")
    print("=" * 50)
    print("🔧 Configuration:")
    print(f"OpenAI API Key: {'*' * 20 if config['openai_api_key'] else 'Not configured'}")
    print(f"DeepSeek API Key: {'*' * 20 if config['deepseek_api_key'] else 'Not configured'}")
    print(f"Gemini API Key: {'*' * 20 if config['gemini_api_key'] else 'Not configured'}")
    print(f"Selected Voice: {config.get('selected_voice', 'alice')}")
    print(f"Teaching Style: {config.get('teaching_style', 'Professional')}")
    print()
    
    # Initialize generator
    try:
        generator = EducationalVideoGenerator(config)
    except Exception as e:
        print(f"❌ Failed to initialize generator: {e}")
        return

    # Example topics for educational videos
    topics = [
        "What is HTML?",
    ]

    # Interactive mode
    print("📚 Educational Video Topics:")
    for i, topic in enumerate(topics, 1):
        print(f"{i}. {topic}")
    
    print("\n🎥 Starting video generation...")
    
    # Generate videos for topics
    for topic in topics:
        try:
            print(f"\n{'='*60}")
            print(f"🚀 Generating educational video for: {topic}")
            print(f"{'='*60}")
            
            video_path = generator.generate_educational_video(topic)
            
            print(f"\n🎉 COMPLETED SUCCESSFULLY!")
            print(f"🎥 Video saved: {video_path}")
            print(f"📁 Project folder: {Path(video_path).parent}")

        except Exception as e:
            print(f"\n❌ Error generating video for '{topic}': {e}")
            import traceback
            traceback.print_exc()
            continue
    
    print(f"\n🎆 All video generation tasks completed!")
    print(f"📂 Check output directory: {config['output_dir']}")


# Requirements and setup instructions
REQUIREMENTS = """
# Core dependencies
openai>=1.0.0
requests>=2.28.0
pillow>=9.0.0
python-pptx>=0.6.21
elevenlabs>=0.2.0
torch>=1.9.0
moviepy>=1.0.3
python-dotenv>=0.19.0

# LibreOffice for PowerPoint conversion (cross-platform alternative)
# libreoffice (system package - install via package manager)

# Optional dependencies
streamlit>=1.28.0  # For web UI
"""

SETUP_INSTRUCTIONS = """
🚀 Setup Instructions for Educational Video Generator

1. Install Python dependencies:
   pip install -r requirements.txt

2. Install system dependencies:
   
   Ubuntu/Debian:
   sudo apt update
   sudo apt install ffmpeg

   macOS:
   brew install ffmpeg
   
   Windows:
   - Download FFmpeg from https://ffmpeg.org/

3. Get API keys:
   - OpenAI API key from https://platform.openai.com/
   - DeepSeek API key from https://platform.deepseek.com/

4. Usage examples:
   
   CLI:
   python main1.py "What are embeddings?" --openai-key YOUR_KEY --deepseek-key YOUR_KEY
   
   Environment variables:
   export OPENAI_API_KEY='your-key-here'
   export DEEPSEEK_API_KEY='your-key-here'
   python main1.py

5. Output structure:
   educational_videos_output/
   ├── topic_name_timestamp/
   │   ├── slides/
   │   ├── images/
   │   ├── audio/
   │   ├── educational_presentation.pptx
   │   ├── narration.json
   │   └── final_video.mp4
"""

if __name__ == "__main__":
    import sys

    # Check if running with CLI arguments
    if len(sys.argv) > 1:
        # Run CLI interface
        sys.exit(run_cli())
    else:
        # Check if environment variables are set for direct execution
        if os.getenv('OPENAI_API_KEY') and os.getenv('DEEPSEEK_API_KEY'):
            # Run main function directly
            main()
        else:
            # Print setup instructions
            print(SETUP_INSTRUCTIONS)
            print("\n" + "="*60)
            print("To run directly, set environment variables:")
            print("export OPENAI_API_KEY='your-key-here'")
            print("export DEEPSEEK_API_KEY='your-key-here'")
            print("export GEMINI_API_KEY='your-key-here'  # Optional")
            print("\nOr use CLI arguments:")
            print("python main1.py 'What is Python?' --openai-key YOUR_KEY --deepseek-key YOUR_KEY")
            sys.exit(0)