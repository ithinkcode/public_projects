# Educational Video Generator

An AI-powered application that automatically generates educational videos with slides, narration, and background music. Built with React frontend and Python backend using multiple AI APIs.

## Features

- 🎯 **AI Content Generation** - Automated slide creation and educational content
- 🗣️ **Voice Synthesis** - Natural-sounding narration with ElevenLabs
- 🎵 **Background Music** - Integrated audio enhancement
- 📱 **Responsive Frontend** - Modern React interface with Tailwind CSS
- 🐳 **Docker Support** - Complete containerized deployment
- 📊 **Multiple Formats** - PowerPoint and video output

## Quick Start with Docker

1. **Clone and setup environment**
   ```bash
   git clone <repository-url>
   cd educational-video-generator
   cp .env.example .env
   ```

2. **Add your API keys to `.env`**
   ```env
   DEEPSEEK_API_KEY=your_deepseek_api_key_here
   OPENAI_API_KEY=your_openai_api_key_here
   ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
   ```

3. **Start the application**
   ```bash
   docker-compose up --build
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000

## Architecture

```
┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │
│   React/Vite    │◄──►│   Python/Flask  │
│   Port: 3000    │    │   Port: 8000    │
└─────────────────┘    └─────────────────┘
         │                       │
         └───────────────────────┘
                    │
            ┌───────▼───────┐
            │ Shared Volumes │
            │ - Videos       │
            │ - Assets       │
            │ - Voice Library│
            └───────────────┘
```

## API Keys Required

- **DeepSeek API** - For AI content generation
- **OpenAI API** - Alternative AI content generation
- **ElevenLabs API** - For voice synthesis and narration

## Development Setup

### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

### Backend Development
```bash
cd backend
pip install -r requirements.txt
python backend_api.py
```

## Generated Content Structure

```
educational_videos_output/
├── topic_[name]_[timestamp]/
│   ├── final_video.mp4
│   ├── educational_presentation.pptx
│   ├── slides/
│   ├── audio/
│   ├── images/
│   └── generation_report.txt
```

## Docker Services

- **Frontend Container**: React application with Vite dev server
- **Backend Container**: Python Flask API with AI integrations
- **Shared Volumes**: Persistent storage for generated content
- **Health Checks**: Automatic service monitoring and restart
- **Custom Network**: Isolated container communication

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DEEPSEEK_API_KEY` | DeepSeek AI API key | Yes |
| `OPENAI_API_KEY` | OpenAI API key | Yes |
| `ELEVENLABS_API_KEY` | ElevenLabs voice API key | Yes |
| `NODE_ENV` | Node environment | Auto-set |
| `PYTHONUNBUFFERED` | Python output buffering | Auto-set |

## Usage

1. Open the frontend at http://localhost:3000
2. Enter your topic and target audience
3. Configure voice and background music preferences
4. Click "Generate Video" to start the AI generation process
5. Monitor progress and download completed videos

## Troubleshooting

### Container Issues
```bash
# View logs
docker-compose logs frontend
docker-compose logs backend

# Restart services
docker-compose restart

# Rebuild containers
docker-compose up --build --force-recreate
```

### API Connection Issues
- Verify API keys in `.env` file
- Check network connectivity
- Review backend logs for API errors

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test with Docker Compose
5. Submit a pull request

## License

This project is licensed under the MIT License.