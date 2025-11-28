import React, { useState, useRef } from 'react';
import { Play, Pause, Music } from 'lucide-react';

const BackgroundMusicSelector = ({ selectedMusic, onMusicChange, compact = false }) => {
  const [playingMusic, setPlayingMusic] = useState(null);
  const audioRefs = useRef({});

  const musicOptions = [
    { id: 'none', name: 'None', description: 'No background music' },
    { id: 'ambient_calm', name: 'Ambient Calm', description: 'Peaceful and calming background' },
    { id: 'upbeat_learning', name: 'Upbeat Learning', description: 'Energetic and motivating' },
    { id: 'focus_flow', name: 'Focus Flow', description: 'Subtle and concentration-friendly' }
  ];

  const playMusicPreview = async (musicId) => {
    // If "none" is selected, don't try to play anything
    if (musicId === 'none') {
      return;
    }

    // Stop currently playing audio
    if (playingMusic && audioRefs.current[playingMusic]) {
      audioRefs.current[playingMusic].pause();
      audioRefs.current[playingMusic].currentTime = 0;
    }

    if (playingMusic === musicId) {
      setPlayingMusic(null);
      return;
    }

    try {
      // Create or get audio element
      if (!audioRefs.current[musicId]) {
        audioRefs.current[musicId] = new Audio(`http://localhost:8000/background-music/${musicId}.mp3`);
      }

      const audio = audioRefs.current[musicId];
      
      audio.onended = () => {
        setPlayingMusic(null);
      };

      audio.onerror = () => {
        console.error(`Failed to load background music preview for ${musicId}`);
        setPlayingMusic(null);
      };

      setPlayingMusic(musicId);
      await audio.play();
    } catch (error) {
      console.error('Error playing background music preview:', error);
      setPlayingMusic(null);
    }
  };

  const stopAllAudio = () => {
    Object.values(audioRefs.current).forEach(audio => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });
    setPlayingMusic(null);
  };

  React.useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopAllAudio();
    };
  }, []);

  // Compact mode for integration into forms
  if (compact) {
    const selectedMusicData = musicOptions.find(m => m.id === selectedMusic);
    
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Background Music</label>
        <div className="flex space-x-2">
          <select 
            value={selectedMusic}
            onChange={(e) => onMusicChange(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
          >
            {musicOptions.map((music) => (
              <option key={music.id} value={music.id}>
                {music.name}
              </option>
            ))}
          </select>
          {selectedMusic !== 'none' && (
            <button
              type="button"
              onClick={() => playMusicPreview(selectedMusic)}
              className={`
                px-3 py-2 border border-gray-300 rounded-lg transition-colors duration-200
                ${playingMusic === selectedMusic
                  ? 'bg-red-100 text-red-600 border-red-300'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
                }
              `}
              title={playingMusic === selectedMusic ? 'Stop preview' : 'Play preview'}
            >
              {playingMusic === selectedMusic ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
        {/* {selectedMusicData && selectedMusicData.id !== 'none' && (
          <p className="text-xs text-gray-500">
            {selectedMusicData.description}
          </p>
        )} */}
      </div>
    );
  }

  // Full mode for dedicated music selection
  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-gray-700">
        <Music className="inline w-4 h-4 mr-2" />
        Background Music Selection
      </label>
      
      <div className="grid gap-3">
        {musicOptions.map((music) => (
          <div
            key={music.id}
            className={`
              relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200
              ${selectedMusic === music.id 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 hover:border-gray-300 bg-white'
              }
            `}
            onClick={() => onMusicChange(music.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <div>
                    <h3 className="font-medium text-gray-900">{music.name}</h3>
                    <p className="text-sm text-gray-500">
                      {music.description}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {selectedMusic === music.id && (
                  <span className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-100 rounded">
                    Selected
                  </span>
                )}
                
                {music.id !== 'none' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playMusicPreview(music.id);
                    }}
                    className={`
                      p-2 rounded-full transition-colors duration-200
                      ${playingMusic === music.id
                        ? 'bg-red-100 text-red-600 hover:bg-red-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }
                    `}
                    title={playingMusic === music.id ? 'Stop preview' : 'Play preview'}
                  >
                    {playingMusic === music.id ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="text-xs text-gray-500 mt-2">
        Click on a music option to select it, or use the play button to hear a preview
      </div>
    </div>
  );
};

export default BackgroundMusicSelector;