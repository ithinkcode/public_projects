import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Download, 
  Save, 
  Clock, 
  Loader2,
  Eye,
  Share,
  Settings,
  Monitor,
  Volume2,
  Maximize,
  Minimize,
  SkipBack,
  SkipForward,
  FileText,
  Video
} from 'lucide-react';
import { videoGeneratorAPI } from '../services/api';

const GenerationControlPanel = ({ generationStep, currentResult, onGenerate }) => {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [previewMode, setPreviewMode] = useState('thumbnail');
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isDownloading, setIsDownloading] = useState({ video: false, ppt: false, script: false });
  const [videoDimensions, setVideoDimensions] = useState({ width: 1920, height: 1080, aspectRatio: 16/9 });
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);

  // Reset video playing state when currentResult changes and load video metadata
  useEffect(() => {
    setIsVideoPlaying(false);
    if (currentResult?.videoPath) {
      loadVideoMetadata();
    }
  }, [currentResult]);

  const loadVideoMetadata = async () => {
    if (!currentResult?.videoPath) return;
    
    setIsLoadingMetadata(true);
    try {
      // Try to get metadata from backend first
      if (currentResult.technicalInfo?.resolution) {
        const resolution = currentResult.technicalInfo.resolution;
        const [width, height] = resolution.split('x').map(Number);
        if (width && height) {
          setVideoDimensions({
            width,
            height,
            aspectRatio: width / height
          });
          setIsLoadingMetadata(false);
          return;
        }
      }

      // Fallback: Create a temporary video element to get dimensions
      const video = document.createElement('video');
      video.preload = 'metadata';
      
      video.onloadedmetadata = () => {
        setVideoDimensions({
          width: video.videoWidth,
          height: video.videoHeight,
          aspectRatio: video.videoWidth / video.videoHeight
        });
        setIsLoadingMetadata(false);
      };
      
      video.onerror = () => {
        // Fallback to 16:9 if we can't load metadata
        setVideoDimensions({ width: 1920, height: 1080, aspectRatio: 16/9 });
        setIsLoadingMetadata(false);
      };
      
      video.src = `http://localhost:8000/stream-video?path=${encodeURIComponent(currentResult.videoPath)}`;
    } catch (error) {
      console.error('Error loading video metadata:', error);
      setVideoDimensions({ width: 1920, height: 1080, aspectRatio: 16/9 });
      setIsLoadingMetadata(false);
    }
  };

  useEffect(() => {
    if (generationStep === 'generating') {
      const steps = [
        'Analyzing content...',
        'Generating script...',
        'Creating visuals...',
        'Synthesizing voice...',
        'Assembling video...',
        'Finalizing output...'
      ];
      
      let stepIndex = 0;
      let progressValue = 0;
      
      const interval = setInterval(() => {
        if (stepIndex < steps.length) {
          setCurrentStep(steps[stepIndex]);
          progressValue += 16.67; // ~100/6 steps
          setProgress(Math.min(progressValue, 100));
          stepIndex++;
          
          if (stepIndex >= steps.length) {
            clearInterval(interval);
          }
        }
      }, 500);
      
      return () => clearInterval(interval);
    }
  }, [generationStep]);



  const handleDownload = async (type) => {
    if (!currentResult) return;

    setIsDownloading(prev => ({ ...prev, [type]: true }));
    
    try {
      let blob, filename;
      
      switch (type) {
        case 'video':
          blob = await videoGeneratorAPI.downloadVideo(currentResult.videoPath);
          filename = `${currentResult.topicId || 'video'}.mp4`;
          break;
        case 'ppt':
          if (!currentResult.presentationPath) {
            alert('PowerPoint presentation not available for this video');
            return;
          }
          blob = await videoGeneratorAPI.downloadPresentation(currentResult.presentationPath);
          filename = `${currentResult.topicId || 'presentation'}.pptx`;
          break;
        case 'script':
          if (!currentResult.scriptPath) {
            alert('Script file not available for this video');
            return;
          }
          blob = await videoGeneratorAPI.downloadScript(currentResult.scriptPath);
          filename = `${currentResult.topicId || 'script'}.json`;
          break;
        default:
          return;
      }

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error(`Download ${type} failed:`, error);
      alert(`Failed to download ${type}. Please try again.`);
    } finally {
      setIsDownloading(prev => ({ ...prev, [type]: false }));
    }
  };

  const startInlinePlayback = () => {
    if (!currentResult?.videoPath) return;
    setIsVideoPlaying(true);
  };

  const handleVideoEnded = () => {
    setIsVideoPlaying(false);
  };

  const handleVideoError = () => {
    setIsVideoPlaying(false);
    alert('Error loading video. Please try again.');
  };

  const handleVideoLoadedMetadata = (event) => {
    const video = event.target;
    if (video.videoWidth && video.videoHeight) {
      setVideoDimensions({
        width: video.videoWidth,
        height: video.videoHeight,
        aspectRatio: video.videoWidth / video.videoHeight
      });
    }
  };

  return (
    <section className="platform-section py-16">
        <div className="card-container">
        <div className="card-header">
          <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: 'white' }}>
            Video Generation Control
          </h2>
          <p className="text-xl text-muted max-w-3xl mx-auto">
            Monitor your video creation process and preview results
          </p>
        </div>

        {/* Expanded Video Preview - Full Width Dominant Element */}
        <div className="w-full max-w-6xl mx-auto mb-8">
          <div className="standard-card white-card" style={{ overflow: 'hidden' }}>
            <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
                  <Monitor className="h-6 w-6" />
                  <span>Video Preview</span>
                </h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setPreviewMode(previewMode === 'thumbnail' ? 'fullscreen' : 'thumbnail')}
                    className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-200"
                  >
                    <Maximize className="h-5 w-5" />
                  </button>
                  <button className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-200">
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Large Video Preview Area - Dynamic Aspect Ratio */}
            <div 
              className="bg-gray-100 flex items-center justify-center relative overflow-hidden rounded-lg w-full"
              style={{ 
                aspectRatio: videoDimensions.aspectRatio,
                minHeight: 'clamp(300px, 40vh, 500px)',
                maxHeight: '70vh'
              }}
            >
                {currentResult ? (
                  isLoadingMetadata ? (
                    /* Loading metadata state */
                    <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative">
                      <div className="text-center space-y-4">
                        <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto">
                          <Loader2 className="h-8 w-8 text-gray-400 animate-spin" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-lg font-semibold text-gray-700">Loading Video</h4>
                          <p className="text-sm text-gray-500">Preparing optimal preview...</p>
                        </div>
                      </div>
                    </div>
                  ) : isVideoPlaying ? (
                    /* Inline Video Player */
                    <video
                      controls
                      autoPlay
                      className="w-full h-full"
                      src={`http://localhost:8000/stream-video?path=${encodeURIComponent(currentResult.videoPath)}`}
                      onEnded={handleVideoEnded}
                      onError={handleVideoError}
                      onLoadedMetadata={handleVideoLoadedMetadata}
                      style={{ 
                        backgroundColor: '#000',
                        objectFit: 'contain', // Maintain aspect ratio without cropping
                        width: '100%',
                        height: '100%'
                      }}
                    >
                      Your browser does not support the video tag.
                    </video>
                  ) : (
                    /* Click-to-Play Preview */
                    <div 
                      className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative cursor-pointer group"
                      onClick={startInlinePlayback}
                    >
                      <div className="text-center space-y-6">
                        <div className="w-24 h-24 bg-success-100 rounded-full flex items-center justify-center mx-auto shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300">
                          <Play className="h-12 w-12 text-success-600" />
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-2xl font-bold text-gray-900">{currentResult.topic || currentResult.title}</h4>
                          <div className="flex items-center justify-center space-x-4 text-gray-600">
                            <div className="flex items-center space-x-1">
                              <Clock className="h-4 w-4" />
                              <span>Duration: {currentResult.metadata?.duration || currentResult.duration}</span>
                            </div>
                            {currentResult.metadata?.totalSlides && (
                              <div className="flex items-center space-x-1">
                                <FileText className="h-4 w-4" />
                                <span>{currentResult.metadata.totalSlides} slides</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-base text-gray-500 font-medium">
                          Click anywhere to play
                        </div>
                      </div>
                      
                      {/* Video quality badge */}
                      <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm">
                        {videoDimensions.width && videoDimensions.height ? 
                          `${videoDimensions.width}×${videoDimensions.height}` : 
                          (currentResult.technicalInfo?.resolution || 'HD 1080p')
                        }
                      </div>
                      
                      {/* Hover overlay effect */}
                      <div className="absolute inset-0 bg-primary-500/0 group-hover:bg-primary-500/10 transition-all duration-300 rounded-lg"></div>
                    </div>
                  )
                ) : (
                  <div className="text-center space-y-6">
                    <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto">
                      <Eye className="h-12 w-12 text-gray-400" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-2xl font-bold text-gray-700">Preview Area</h4>
                      <p className="text-lg text-gray-500">Your video preview will appear here after generation</p>
                      <p className="text-sm text-gray-400">Generate a video to see your educational content</p>
                    </div>
                  </div>
                )}
              </div>

              {generationStep === 'generating' && (
                <div className="p-6 bg-primary-50 border-t border-primary-100">
                  <div className="flex items-center space-x-3 mb-3">
                    <Loader2 className="h-5 w-5 text-primary-600 animate-spin" />
                    <span className="text-base font-medium text-primary-800">Generating Video</span>
                  </div>
                  <div className="w-full bg-primary-200 rounded-full h-3">
                    <div 
                      className="bg-primary-600 h-3 rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-sm text-primary-600 mt-2">
                    <span>{Math.round(progress)}% complete</span>
                    <span>{currentStep}</span>
                  </div>
                </div>
              )}
            </div>
            
            {/* Download Actions - Directly below video */}
            {currentResult && (
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button 
                    onClick={() => handleDownload('video')}
                    disabled={isDownloading.video}
                    className="flex items-center justify-center space-x-2 px-6 py-4 bg-success-600 text-white text-base font-medium rounded-xl hover:bg-success-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {isDownloading.video ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Video className="h-5 w-5" />
                    )}
                    <span>Download Video</span>
                  </button>
                  
                  <button 
                    onClick={() => handleDownload('ppt')}
                    disabled={isDownloading.ppt || !currentResult.presentationPath}
                    className="flex items-center justify-center space-x-2 px-6 py-4 bg-blue-600 text-white text-base font-medium rounded-xl hover:bg-blue-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {isDownloading.ppt ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                    <span>Download PPT</span>
                  </button>
                  
                  <button 
                    onClick={() => handleDownload('script')}
                    disabled={isDownloading.script || !currentResult.scriptPath}
                    className="flex items-center justify-center space-x-2 px-6 py-4 bg-purple-600 text-white text-base font-medium rounded-xl hover:bg-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {isDownloading.script ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Download className="h-5 w-5" />
                    )}
                    <span>Download Script</span>
                  </button>
                </div>
                
                <button className="w-full flex items-center justify-center space-x-2 px-6 py-3 border-2 border-gray-300 text-gray-700 text-base font-medium rounded-xl hover:bg-gray-50 transition-colors">
                  <Share className="h-5 w-5" />
                  <span>Share Video</span>
                </button>
                
                {/* Generate Another Video Button */}
                <button
                  onClick={() => onGenerate({ topic: 'Sample topic for testing' })}
                  className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-primary-600 to-secondary-600 text-white text-base font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>Generate Another Video</span>
                </button>
              </div>
            )}
            
            {/* Generation Controls for when no video is available */}
            {!currentResult && (
              <div className="mt-8 w-full max-w-2xl mx-auto">
                {generationStep === 'ready' && (
                  <button
                    onClick={() => onGenerate({ topic: 'Sample topic for testing' })}
                    className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-primary-600 to-secondary-600 text-white text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200"
                  >
                    <Play className="h-5 w-5" />
                    <span>Generate Video Now</span>
                  </button>
                )}

                {generationStep === 'generating' && (
                  <button
                    disabled
                    className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gray-300 text-gray-500 text-lg font-semibold rounded-xl cursor-not-allowed"
                  >
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Creating Your Video...</span>
                  </button>
                )}

                {generationStep === 'error' && (
                  <button
                    onClick={() => onGenerate({ topic: 'Sample topic for testing' })}
                    className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-error-600 to-error-700 text-white text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span>Retry Generation</span>
                  </button>
                )}
              </div>
            )}
        </div>
      </div>
    </section>
  );
};

GenerationControlPanel.displayName = 'GenerationControlPanel';

export default GenerationControlPanel;