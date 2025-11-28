import React, { useState, useEffect } from 'react';
import { Play, Calendar, Clock, Layers, Download } from 'lucide-react';
import { useVideoGenerator } from '../contexts/VideoGeneratorContext';
import { toast } from 'react-hot-toast';

const RecentVideos = () => {
  const { state, actions } = useVideoGenerator();
  const [downloading, setDownloading] = useState({});

  useEffect(() => {
    actions.loadRecentVideos();
  }, []);

  const handleDownload = async (video) => {
    setDownloading(prev => ({ ...prev, [video.id]: true }));
    try {
      // Implementation for download
      toast.success('Download started!');
    } catch (error) {
      toast.error('Download failed');
    } finally {
      setDownloading(prev => ({ ...prev, [video.id]: false }));
    }
  };

  if (!state.recentVideos.length) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">📚 Recent Educational Videos</h2>
        <div className="text-center py-8 text-gray-500">
          <Play className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No videos generated yet. Create your first educational video above!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">📚 Recent Educational Videos</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {state.recentVideos.map((video) => (
          <div key={video.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-gray-900 line-clamp-2">{video.topic}</h3>
              <Play className="h-5 w-5 text-primary-600 flex-shrink-0 ml-2" />
            </div>
            
            <div className="space-y-2 text-sm text-gray-600 mb-4">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                <span>{video.createdAt}</span>
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                <span>{Math.floor(video.duration / 60)} minutes</span>
              </div>
              <div className="flex items-center">
                <Layers className="h-4 w-4 mr-2" />
                <span>{video.slides} slides</span>
              </div>
            </div>
            
            <button
              onClick={() => handleDownload(video)}
              disabled={downloading[video.id]}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>{downloading[video.id] ? 'Downloading...' : 'Download'}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentVideos;