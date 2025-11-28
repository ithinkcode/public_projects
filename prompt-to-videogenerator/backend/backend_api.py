#!/usr/bin/env python3
"""
FastAPI Backend Wrapper for Educational Video Generator
Provides REST API endpoints for the React frontend
"""

import os
import json
import uuid
import asyncio
import logging
from pathlib import Path
from typing import Dict, Any, Optional, List
from datetime import datetime
import traceback

from fastapi import FastAPI, HTTPException, BackgroundTasks, Request, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import uvicorn

# Import the main video generator
from main1 import EducationalVideoGenerator, VideoQualityChecker

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('api.log', encoding='utf-8'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Global task storage (in production, use Redis or database)
generation_tasks = {}

# Pydantic models
class VideoGenerationRequest(BaseModel):
    prompt: str
    additionalContext: Optional[str] = ""
    config: Dict[str, Any]
    preferences: Dict[str, Any]

class APIKeyValidationRequest(BaseModel):
    openaiApiKey: Optional[str] = ""
    deepseekApiKey: Optional[str] = ""
    elevenlabsApiKey: Optional[str] = ""
    geminiApiKey: Optional[str] = ""

# Create FastAPI app
app = FastAPI(
    title="Educational Video Generator API",
    description="REST API for generating educational videos using AI",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files
app.mount("/static", StaticFiles(directory="educational_videos_output"), name="static")
app.mount("/voice-library", StaticFiles(directory="voice-library"), name="voice-library")
app.mount("/background-music", StaticFiles(directory="background-music"), name="background-music")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    logger.info("Health check endpoint accessed")
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "Educational Video Generator API"
    }

@app.get("/system-status")
async def get_system_status():
    """Get system status and dependencies"""
    logger.info("System status check requested")
    try:
        # Check dependencies
        dependencies = {}
        
        # Check FFmpeg
        try:
            import subprocess
            result = subprocess.run(['ffmpeg', '-version'], 
                                  capture_output=True, text=True, timeout=5)
            dependencies['ffmpeg'] = result.returncode == 0
        except:
            dependencies['ffmpeg'] = False
        
        # Check other dependencies
        try:
            from elevenlabs.client import ElevenLabs
            dependencies['elevenlabs'] = True
        except ImportError:
            dependencies['elevenlabs'] = False
        
        try:
            import openai
            dependencies['openai'] = True
        except ImportError:
            dependencies['openai'] = False
        
        try:
            from pptx import Presentation
            dependencies['python_pptx'] = True
        except ImportError:
            dependencies['python_pptx'] = False
        
        status_result = {
            "dependencies": dependencies,
            "apiKeys": {
                "openai": False,  # These will be checked by frontend
                "deepseek": False,
                "gemini": False
            }
        }
        logger.info(f"System status check completed: {dependencies}")
        return status_result
    except Exception as e:
        logger.error(f"System status check failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"System status check failed: {str(e)}")

@app.post("/validate-api-keys")
async def validate_api_keys(request: APIKeyValidationRequest):
    """Validate API keys"""
    logger.info("API key validation requested")
    validation_results = {
        "openai": bool(request.openaiApiKey and len(request.openaiApiKey) > 10),
        "deepseek": bool(request.deepseekApiKey and len(request.deepseekApiKey) > 10),
        "gemini": bool(request.geminiApiKey and len(request.geminiApiKey) > 10)
    }
    logger.info(f"API key validation completed: {validation_results}")
    
    return {"validation": validation_results}

@app.post("/upload-logo")
async def upload_logo(logo: UploadFile = File(...), topic: str = Form(...)):
    """Upload logo file for video generation"""
    logger.info(f"Logo upload requested for topic: {topic}")
    try:
        # Validate file type
        if not logo.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Create project directory name from topic
        import re
        project_name = re.sub(r'[^\w\s-]', '', topic.lower())
        project_name = re.sub(r'[\s_-]+', '_', project_name)
        
        # Create timestamp for uniqueness
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        project_dir_name = f"{project_name}_{timestamp}"
        
        # Create project directory
        output_dir = Path("./educational_videos_output")
        output_dir.mkdir(exist_ok=True)
        
        project_dir = output_dir / project_dir_name
        project_dir.mkdir(exist_ok=True)
        
        # Save logo file
        logo_path = project_dir / "logo.png"
        
        # Read and save file
        content = await logo.read()
        with open(logo_path, "wb") as f:
            f.write(content)
        
        logger.info(f"Logo saved to: {logo_path}")
        
        return {
            "logoPath": str(logo_path),
            "projectDir": str(project_dir),
            "message": "Logo uploaded successfully"
        }
        
    except Exception as e:
        logger.error(f"Logo upload failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Logo upload failed: {str(e)}")

@app.post("/generate-video-with-logo")
async def generate_video_with_logo(
    background_tasks: BackgroundTasks,
    logoFile: UploadFile = File(None),
    payload: str = Form(...)
):
    """Start video generation process with logo file"""
    logger.info("Video generation with logo requested")
    try:
        # Parse the JSON payload
        import json
        request_data = json.loads(payload)
        
        # Create request object
        class VideoGenRequest:
            def __init__(self, data):
                self.prompt = data.get('prompt', '')
                self.additionalContext = data.get('additionalContext', '')
                self.config = data.get('config', {})
                self.preferences = data.get('preferences', {})
        
        request = VideoGenRequest(request_data)
        
        # Validate required fields
        if not request.prompt.strip():
            raise HTTPException(status_code=400, detail="Prompt is required")
        
        if not request.config.get('openaiApiKey') or not request.config.get('deepseekApiKey') or not request.config.get('elevenlabsApiKey'):
            raise HTTPException(status_code=400, detail="OpenAI, DeepSeek, and ElevenLabs API keys are required")
        
        # Generate task ID
        task_id = str(uuid.uuid4())
        logger.info(f"Generated task ID: {task_id}")
        
        # Save logo file if provided
        if logoFile and logoFile.filename:
            try:
                # Save logo to temporary location
                temp_dir = Path("./temp_logos")
                temp_dir.mkdir(exist_ok=True)
                
                # Create unique filename
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S_%f')
                temp_logo_path = temp_dir / f"logo_{timestamp}.png"
                
                # Read and save file
                content = await logoFile.read()
                with open(temp_logo_path, "wb") as f:
                    f.write(content)
                
                logger.info(f"Logo saved to temp location: {temp_logo_path}")
                
                # Add logo info to preferences  
                request.preferences['logoTempPath'] = str(temp_logo_path)
                request.preferences['hasLogo'] = True
                
            except Exception as e:
                logger.error(f"Failed to save logo: {e}")
                # Continue without logo
        
        # Initialize task status
        generation_tasks[task_id] = {
            "status": "pending",
            "progress": 0,
            "message": "Starting video generation...",
            "result": None,
            "error": None,
            "created_at": datetime.now().isoformat()
        }
        logger.info(f"Task {task_id} initialized")
        
        # Start background task
        background_tasks.add_task(
            generate_video_background,
            task_id,
            request.prompt,
            request.additionalContext,
            request.config,
            request.preferences
        )
        
        logger.info(f"Task {task_id} started successfully")
        return {"taskId": task_id, "status": "started"}
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")
    except Exception as e:
        logger.error(f"Failed to start video generation with logo: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start video generation: {str(e)}")

@app.post("/generate-video")
async def generate_video(request: VideoGenerationRequest, background_tasks: BackgroundTasks):
    """Start video generation process"""
    logger.info(f"Video generation requested for prompt: {request.prompt[:50]}...")
    try:
        # Validate required fields
        if not request.prompt.strip():
            raise HTTPException(status_code=400, detail="Prompt is required")
        
        if not request.config.get('openaiApiKey') or not request.config.get('deepseekApiKey') or not request.config.get('elevenlabsApiKey'):
            raise HTTPException(status_code=400, detail="OpenAI, DeepSeek, and ElevenLabs API keys are required")
        
        # Generate task ID
        task_id = str(uuid.uuid4())
        logger.info(f"Generated task ID: {task_id}")
        
        # Initialize task status
        generation_tasks[task_id] = {
            "status": "pending",
            "progress": 0,
            "message": "Starting video generation...",
            "result": None,
            "error": None,
            "created_at": datetime.now().isoformat()
        }
        logger.info(f"Task {task_id} initialized")
        
        # Start background task
        background_tasks.add_task(
            generate_video_background,
            task_id,
            request.prompt,
            request.additionalContext,
            request.config,
            request.preferences
        )
        
        logger.info(f"Task {task_id} started successfully")
        return {"taskId": task_id, "status": "started"}
        
    except Exception as e:
        logger.error(f"Failed to start video generation: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start video generation: {str(e)}")

async def generate_video_background(
    task_id: str,
    prompt: str,
    additional_context: str,
    config: Dict[str, Any],
    preferences: Dict[str, Any]
):
    """Background task for video generation"""
    logger.info(f"Starting background video generation for task {task_id}")
    try:
        # Update status
        generation_tasks[task_id].update({
            "status": "in_progress",
            "progress": 5,
            "message": "Initializing video generator..."
        })
        
        # Create generator instance
        logger.info(f"Task {task_id}: Creating video generator instance")
        generator = EducationalVideoGenerator(config, preferences)
        
        # Update progress
        generation_tasks[task_id].update({
            "progress": 10,
            "message": "Generating educational script..."
        })
        
        # Generate enhanced prompt
        enhanced_prompt = f"""
        Topic: {prompt}
        Target Audience: {preferences.get('targetAudience', 'Beginners')}
        Additional Context: {additional_context if additional_context else 'None'}
        
        Requirements:
        - Include real-world examples: {preferences.get('includeExamples', True)}
        - Use analogies: {preferences.get('includeAnalogies', True)}
        - Address misconceptions: {preferences.get('includeMisconceptions', False)}
        """
        
        # Handle logo file if provided
        if preferences.get('logoFile'):
            try:
                logo_file = preferences['logoFile']
                if hasattr(logo_file, 'read'):  # File-like object
                    # This would be handled differently in the actual implementation
                    # For now, we'll pass the logo data through preferences
                    logger.info(f"Task {task_id}: Logo file provided")
            except Exception as e:
                logger.warning(f"Task {task_id}: Could not process logo file: {e}")

        # Generate video (this is the long-running process)
        logger.info(f"Task {task_id}: Starting video generation process")
        video_path = await asyncio.get_event_loop().run_in_executor(
            None, generator.generate_educational_video, enhanced_prompt
        )
        logger.info(f"Task {task_id}: Video generation completed at {video_path}")
        
        # Update progress
        generation_tasks[task_id].update({
            "progress": 90,
            "message": "Finalizing video and metadata..."
        })
        
        # Get project directory and metadata
        project_dir = Path(video_path).parent
        metadata_path = project_dir / "narration.json"
        
        # Load metadata
        metadata = {}
        if metadata_path.exists():
            with open(metadata_path, 'r', encoding='utf-8') as f:
                metadata = json.load(f)
        
        # Get video quality info
        video_quality = VideoQualityChecker.check_video_file(video_path)
        
        # Prepare result
        result = {
            "taskId": task_id,
            "videoPath": str(video_path),
            "projectPath": str(project_dir),
            "topicId": project_dir.name,
            "topic": prompt,
            "timestamp": datetime.now().isoformat(),
            "metadata": {
                "totalSlides": metadata.get("total_slides", 0),
                "duration": metadata.get("estimated_total_duration", 0),
                "selectedVoice": metadata.get("voice_configuration", {}).get("selected_voice", ""),
                "teachingStyle": metadata.get("voice_configuration", {}).get("teaching_style", ""),
                "voiceSpeed": metadata.get("voice_configuration", {}).get("voice_speed", ""),
                "educationalApproach": {
                    "targetAudience": preferences.get('targetAudience', 'Beginners'),
                    "teachingStyle": config.get('voiceEmotion', 'professional'),
                    "emotionalTone": config.get('voiceEmotion', 'professional')
                },
                "learningObjectives": []  # Extract from script if available
            },
            "technicalInfo": {
                "resolution": video_quality.get("resolution", "1920x1080"),
                "fileSize": f"{video_quality.get('size_mb', 0):.1f} MB",
                "duration": video_quality.get("duration", 0),
                "codec": video_quality.get("video_codec", "h264")
            },
            "scriptData": metadata,
            "presentationPath": str(project_dir / "educational_presentation.pptx") if (project_dir / "educational_presentation.pptx").exists() else None,
            "scriptPath": str(metadata_path) if metadata_path.exists() else None
        }
        
        # Update final status
        logger.info(f"Task {task_id}: Video generation completed successfully")
        generation_tasks[task_id].update({
            "status": "completed",
            "progress": 100,
            "message": "Video generation completed successfully!",
            "result": result
        })
        
    except Exception as e:
        error_message = str(e)
        logger.error(f"Task {task_id}: Video generation failed - {error_message}")
        logger.error(f"Task {task_id}: Traceback - {traceback.format_exc()}")
        generation_tasks[task_id].update({
            "status": "failed",
            "progress": 0,
            "message": "Video generation failed",
            "error": error_message
        })

@app.get("/generation-status/{task_id}")
async def get_generation_status(task_id: str):
    """Get generation status by task ID"""
    logger.info(f"Status check requested for task: {task_id}")
    if task_id not in generation_tasks:
        logger.warning(f"Task not found: {task_id}")
        raise HTTPException(status_code=404, detail="Task not found")
    
    status = generation_tasks[task_id]
    logger.info(f"Task {task_id} status: {status['status']} - {status['progress']}%")
    return status

@app.get("/recent-videos")
async def get_recent_videos():
    """Get list of recent videos"""
    logger.info("Recent videos list requested")
    try:
        output_dir = Path("./educational_videos_output")
        if not output_dir.exists():
            return {"videos": []}
        
        # Get recent project directories
        project_dirs = [d for d in output_dir.iterdir() if d.is_dir()]
        project_dirs.sort(key=lambda x: x.stat().st_mtime, reverse=True)
        
        videos = []
        for project_dir in project_dirs[:10]:  # Limit to 10 most recent
            metadata_path = project_dir / "narration.json"
            video_path = project_dir / "final_video.mp4"
            
            if metadata_path.exists() and video_path.exists():
                try:
                    with open(metadata_path, 'r', encoding='utf-8') as f:
                        metadata = json.load(f)
                    
                    videos.append({
                        "id": project_dir.name,
                        "topic": metadata.get("topic_prompt", "Unknown"),
                        "videoPath": str(video_path),
                        "projectPath": str(project_dir),
                        "createdAt": metadata.get("generated_at", "Unknown"),
                        "duration": metadata.get("estimated_total_duration", 0),
                        "slides": metadata.get("total_slides", 0)
                    })
                except Exception as e:
                    print(f"Error loading metadata for {project_dir}: {e}")
                    continue
        
        logger.info(f"Found {len(videos)} recent videos")
        return {"videos": videos}
        
    except Exception as e:
        logger.error(f"Failed to get recent videos: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get recent videos: {str(e)}")

@app.get("/download-video")
async def download_video(path: str):
    """Download video file"""
    logger.info(f"Video download requested: {path}")
    file_path = Path(path)
    if not file_path.exists():
        logger.warning(f"Video file not found: {path}")
        raise HTTPException(status_code=404, detail="Video file not found")
    
    logger.info(f"Serving video file: {file_path.name}")
    return FileResponse(
        path=file_path,
        filename=f"{file_path.stem}.mp4",
        media_type="video/mp4"
    )

@app.get("/download-presentation")
async def download_presentation(path: str):
    """Download PowerPoint presentation"""
    logger.info(f"Presentation download requested: {path}")
    file_path = Path(path)
    if not file_path.exists():
        logger.warning(f"Presentation file not found: {path}")
        raise HTTPException(status_code=404, detail="Presentation file not found")
    
    logger.info(f"Serving presentation file: {file_path.name}")
    return FileResponse(
        path=file_path,
        filename=f"{file_path.stem}.pptx",
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation"
    )

@app.get("/download-script")
async def download_script(path: str):
    """Download script JSON file"""
    file_path = Path(path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Script file not found")
    
    return FileResponse(
        path=file_path,
        filename=f"{file_path.stem}.json",
        media_type="application/json"
    )

@app.get("/stream-video")
async def stream_video(path: str):
    """Stream video file"""
    logger.info(f"Video stream requested: {path}")
    file_path = Path(path)
    if not file_path.exists():
        logger.warning(f"Video file not found for streaming: {path}")
        raise HTTPException(status_code=404, detail="Video file not found")
    
    def iterfile(file_path: Path):
        with open(file_path, mode="rb") as file_like:
            yield from file_like
    
    logger.info(f"Streaming video file: {file_path.name}")
    return StreamingResponse(
        iterfile(file_path),
        media_type="video/mp4"
    )

@app.get("/video-metadata")
async def get_video_metadata(path: str):
    """Get video metadata"""
    file_path = Path(path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Video file not found")
    
    try:
        metadata = VideoQualityChecker.check_video_file(str(file_path))
        return metadata
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get video metadata: {str(e)}")

@app.get("/example-prompts")
async def get_example_prompts():
    """Get example prompts for video generation"""
    logger.info("Example prompts requested")
    prompts = [
        {
            "title": "Technical Programming Concept",
            "prompt": "What is Python programming and why is it popular for beginners?",
            "description": "Perfect for explaining programming concepts with practical examples"
        },
        {
            "title": "Science Concept",
            "prompt": "Explain HTML in simple terms with real-world examples",
            "description": "Great for making complex scientific topics accessible"
        },
        {
            "title": "Technology Explanation",
            "prompt": "How does artificial intelligence work? Break it down for non-technical people.",
            "description": "Ideal for explaining modern technology concepts"
        },
        {
            "title": "Web Development",
            "prompt": "What is HTML and how does it create web pages? Include examples.",
            "description": "Comprehensive tutorial format with clear progression"
        },
        {
            "title": "Math Concept",
            "prompt": "Explain the Pythagorean theorem with visual examples and real-world applications",
            "description": "Mathematical concepts with practical applications"
        }
    ]
    
    logger.info(f"Returning {len(prompts)} example prompts")
    return {"prompts": prompts}

# Cleanup old tasks periodically (in production, use proper task queue)
@app.on_event("startup")
async def startup_event():
    """Startup event handler"""
    logger.info("Educational Video Generator API started")
    logger.info("API Documentation: http://localhost:8000/docs")
    print("🚀 Educational Video Generator API started")
    print("📖 API Documentation: http://localhost:8000/docs")

if __name__ == "__main__":
    uvicorn.run(
        "backend_api:app",
        host="0.0.0.0",
        port=8000,
        log_level="debug"
    )