import React, { useState } from 'react';
import { 
  Download, 
  Play, 
  FileText, 
  Presentation,
  Clock,
  Layers,
  Mic,
  Video,
  ChevronDown,
  ChevronUp,
  Eye
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { videoGeneratorAPI } from '../services/api';

const VideoResults = ({ result }) => {
  const [showScript, setShowScript] = useState(false);
  const [downloading, setDownloading] = useState({});

  if (!result) return null;

  const handleDownload = async (type, path, filename) => {
    setDownloading(prev => ({ ...prev, [type]: true }));
    
    try {
      let blob;
      switch (type) {
        case 'video':
          blob = await videoGeneratorAPI.downloadVideo(path);
          break;
        case 'presentation':
          blob = await videoGeneratorAPI.downloadPresentation(path);
          break;
        case 'script':
          blob = await videoGeneratorAPI.downloadScript(path);
          break;
        default:
          throw new Error('Unknown download type');
      }

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} downloaded successfully!`);
    } catch (error) {
      console.error(`Download ${type} failed:`, error);
      toast.error(`Download failed: ${error.message}`);
    } finally {
      setDownloading(prev => ({ ...prev, [type]: false }));
    }
  };

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
      {/* Success Header */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
            <Play className="h-5 w-5 text-white" />
          </div>
          <h2 className="text-xl font-bold text-green-900">
            🎉 Educational Video Generated Successfully!
          </h2>
        </div>
        <p className="text-green-700 mt-2">
          Your educational video has been created with AI-powered teaching excellence.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Player Section */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Video className="h-5 w-5 mr-2 text-primary-600" />
            Your Educational Video
          </h3>
          
          {/* Video Player */}
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            {result.videoPath ? (
              <video
                controls
                className="w-full h-auto"
                poster={`/api/video-thumbnail?path=${encodeURIComponent(result.videoPath)}`}
              >
                <source src={`/api/stream-video?path=${encodeURIComponent(result.videoPath)}`} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="aspect-video flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <Video className="h-12 w-12 mx-auto mb-2" />
                  <p>Video not available</p>
                </div>
              </div>
            )}
          </div>

          {/* Download Buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleDownload('video', result.videoPath, `${result.topicId}_video.mp4`)}
              disabled={downloading.video}
              className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>{downloading.video ? 'Downloading...' : 'Download Video'}</span>
            </button>

            {result.presentationPath && (
              <button
                onClick={() => handleDownload('presentation', result.presentationPath, `${result.topicId}_presentation.pptx`)}
                disabled={downloading.presentation}
                className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Presentation className="h-4 w-4" />
                <span>{downloading.presentation ? 'Downloading...' : 'Download PowerPoint'}</span>
              </button>
            )}

            {result.scriptPath && (
              <button
                onClick={() => handleDownload('script', result.scriptPath, `${result.topicId}_script.json`)}
                disabled={downloading.script}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <FileText className="h-4 w-4" />
                <span>{downloading.script ? 'Downloading...' : 'Download Script'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Video Details Section */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Video Details</h3>
            
            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 rounded-lg p-3 text-center">
                <Layers className="h-6 w-6 text-blue-600 mx-auto mb-1" />
                <div className="text-2xl font-bold text-blue-900">
                  {result.metadata?.totalSlides || 'N/A'}
                </div>
                <div className="text-sm text-blue-700">Total Slides</div>
              </div>

              <div className="bg-green-50 rounded-lg p-3 text-center">
                <Clock className="h-6 w-6 text-green-600 mx-auto mb-1" />
                <div className="text-2xl font-bold text-green-900">
                  {result.metadata?.duration ? formatDuration(result.metadata.duration) : 'N/A'}
                </div>
                <div className="text-sm text-green-700">Duration</div>
              </div>

              <div className="bg-purple-50 rounded-lg p-3 text-center">
                <Mic className="h-6 w-6 text-purple-600 mx-auto mb-1" />
                <div className="text-lg font-bold text-purple-900">
                  {result.metadata?.voiceType || 'N/A'}
                </div>
                <div className="text-sm text-purple-700">Voice Type</div>
              </div>

              <div className="bg-amber-50 rounded-lg p-3 text-center">
                <Video className="h-6 w-6 text-amber-600 mx-auto mb-1" />
                <div className="text-lg font-bold text-amber-900">
                  {result.metadata?.quality || 'HD'}
                </div>
                <div className="text-sm text-amber-700">Quality</div>
              </div>
            </div>
          </div>

          {/* Educational Approach */}
          {result.metadata?.educationalApproach && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">🎯 Educational Approach</h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Target Audience:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    {result.metadata.educationalApproach.targetAudience}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Teaching Style:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    {result.metadata.educationalApproach.teachingStyle}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Emotional Tone:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    {result.metadata.educationalApproach.emotionalTone}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Learning Objectives */}
          {result.metadata?.learningObjectives && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">📚 Learning Objectives</h4>
              <ul className="space-y-1 text-sm">
                {result.metadata.learningObjectives.map((objective, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-primary-600 mr-2">•</span>
                    <span className="text-gray-700">{objective}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Technical Info */}
          {result.technicalInfo && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">🔧 Technical Info</h4>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-gray-600">Resolution:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    {result.technicalInfo.resolution || '1920x1080'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">File Size:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    {result.technicalInfo.fileSize || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Generated:</span>
                  <span className="ml-2 font-medium text-gray-900">
                    {new Date(result.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Educational Script Section */}
      {result.scriptData && (
        <div className="mt-8 pt-6 border-t border-gray-200">
          <button
            onClick={() => setShowScript(!showScript)}
            className="flex items-center space-x-2 text-lg font-semibold text-gray-900 hover:text-primary-700 transition-colors"
          >
            <FileText className="h-5 w-5" />
            <span>Educational Script</span>
            {showScript ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
          
          {showScript && (
            <div className="mt-4 space-y-6">
              {result.scriptData.slides?.map((slide, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="text-lg font-semibold text-gray-900">
                      Slide {slide.slideNumber}: {slide.title}
                    </h4>
                    <span className="text-sm text-gray-500 bg-white px-2 py-1 rounded">
                      {slide.duration}s
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-gray-900 mb-2">Content:</h5>
                      <p className="text-gray-700 text-sm leading-relaxed">
                        {slide.content}
                      </p>
                      
                      <h5 className="font-medium text-gray-900 mt-4 mb-2">Narration:</h5>
                      <p className="text-gray-700 text-sm leading-relaxed italic">
                        "{slide.narrationScript}"
                      </p>
                    </div>
                    
                    <div>
                      <h5 className="font-medium text-gray-900 mb-2">Key Points:</h5>
                      <ul className="space-y-1">
                        {slide.keyPoints?.map((point, pointIndex) => (
                          <li key={pointIndex} className="flex items-start text-sm">
                            <span className="text-primary-600 mr-2">•</span>
                            <span className="text-gray-700">{point}</span>
                          </li>
                        ))}
                      </ul>
                      
                      {/* Media indicators */}
                      <div className="mt-4 flex space-x-3 text-xs">
                        {slide.hasImage && (
                          <span className="flex items-center text-green-600">
                            <Eye className="h-3 w-3 mr-1" />
                            Contains Image
                          </span>
                        )}
                        {slide.hasVideo && (
                          <span className="flex items-center text-blue-600">
                            <Video className="h-3 w-3 mr-1" />
                            Contains Video
                          </span>
                        )}
                        {slide.hasAudio && (
                          <span className="flex items-center text-purple-600">
                            <Mic className="h-3 w-3 mr-1" />
                            Contains Audio
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Project Directory Info */}
      <div className="mt-6 pt-4 border-t border-gray-100">
        <p className="text-sm text-gray-600">
          <strong>Project Directory:</strong> {result.projectPath}
        </p>
      </div>
    </div>
  );
};

export default VideoResults;