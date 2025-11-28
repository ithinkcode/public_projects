import React, { useState, useRef } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';

const VoiceSelector = ({ selectedVoice, onVoiceChange, compact = false }) => {
  const [playingVoice, setPlayingVoice] = useState(null);
  const audioRefs = useRef({});

  const voices = [
    { id: 'alice', name: 'Alice', gender: 'Female', description: 'Warm and friendly' },
    { id: 'aria', name: 'Aria', gender: 'Female', description: 'Professional and clear' },
    { id: 'bill', name: 'Bill', gender: 'Male', description: 'Authoritative and deep' },
    { id: 'brian', name: 'Brian', gender: 'Male', description: 'Casual and approachable' },
    { id: 'rachel', name: 'Rachel', gender: 'Female', description: 'Energetic and engaging' }
  ];

  const playVoicePreview = async (voiceId) => {
    // Stop currently playing audio
    if (playingVoice && audioRefs.current[playingVoice]) {
      audioRefs.current[playingVoice].pause();
      audioRefs.current[playingVoice].currentTime = 0;
    }

    if (playingVoice === voiceId) {
      setPlayingVoice(null);
      return;
    }

    try {
      // Create or get audio element
      if (!audioRefs.current[voiceId]) {
        audioRefs.current[voiceId] = new Audio(`http://localhost:8000/voice-library/voice_preview_${voiceId}.mp3`);
      }

      const audio = audioRefs.current[voiceId];
      
      audio.onended = () => {
        setPlayingVoice(null);
      };

      audio.onerror = () => {
        console.error(`Failed to load voice preview for ${voiceId}`);
        setPlayingVoice(null);
      };

      setPlayingVoice(voiceId);
      await audio.play();
    } catch (error) {
      console.error('Error playing voice preview:', error);
      setPlayingVoice(null);
    }
  };

  const stopAllAudio = () => {
    Object.values(audioRefs.current).forEach(audio => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });
    setPlayingVoice(null);
  };

  React.useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopAllAudio();
    };
  }, []);

  // Compact mode for integration into forms
  if (compact) {
    const selectedVoiceData = voices.find(v => v.id === selectedVoice);
    
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Voice Type</label>
        <div className="flex space-x-2">
          <select 
            value={selectedVoice}
            onChange={(e) => onVoiceChange(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
          >
            {voices.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.name} ({voice.gender})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => playVoicePreview(selectedVoice)}
            className={`
              px-3 py-2 border border-gray-300 rounded-lg transition-colors duration-200
              ${playingVoice === selectedVoice
                ? 'bg-red-100 text-red-600 border-red-300'
                : 'bg-white text-gray-600 hover:bg-gray-50'
              }
            `}
            title={playingVoice === selectedVoice ? 'Stop preview' : 'Play preview'}
          >
            {playingVoice === selectedVoice ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </button>
        </div>
        {/* {selectedVoiceData && (
          <p className="text-xs text-gray-500">
            {selectedVoiceData.description}
          </p>
        )} */}
      </div>
    );
  }

  // Full mode for dedicated voice selection
  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-gray-700">
        <Volume2 className="inline w-4 h-4 mr-2" />
        Voice Selection
      </label>
      
      <div className="grid gap-3">
        {voices.map((voice) => (
          <div
            key={voice.id}
            className={`
              relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200
              ${selectedVoice === voice.id 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 hover:border-gray-300 bg-white'
              }
            `}
            onClick={() => onVoiceChange(voice.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <div>
                    <h3 className="font-medium text-gray-900">{voice.name}</h3>
                    <p className="text-sm text-gray-500">
                      {voice.gender} • {voice.description}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {selectedVoice === voice.id && (
                  <span className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-100 rounded">
                    Selected
                  </span>
                )}
                
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    playVoicePreview(voice.id);
                  }}
                  className={`
                    p-2 rounded-full transition-colors duration-200
                    ${playingVoice === voice.id
                      ? 'bg-red-100 text-red-600 hover:bg-red-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }
                  `}
                  title={playingVoice === voice.id ? 'Stop preview' : 'Play preview'}
                >
                  {playingVoice === voice.id ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="text-xs text-gray-500 mt-2">
        Click on a voice to select it, or use the play button to hear a preview
      </div>
    </div>
  );
};

export default VoiceSelector;