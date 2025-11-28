import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { videoGeneratorAPI } from '../services/api';

// Initial state
const initialState = {
  // API Configuration
  config: {
    openaiApiKey: '',
    deepseekApiKey: '',
    elevenlabsApiKey: '',
    geminiApiKey: '',
    voiceType: 'FEMALE',
    voiceEmotion: 'professional',
    outputDir: './educational_videos_output',
  },
  
  // UI State
  targetAudience: 'Beginners',
  includeExamples: true,
  includeAnalogies: true,
  includeMisconceptions: false,
  
  // Generation State
  isGenerating: false,
  generationProgress: 0,
  generationStatus: '',
  
  // Results
  currentResult: null,
  recentVideos: [],
  
  // System Status
  systemStatus: {
    dependencies: {},
    apiKeys: {
      openai: false,
      deepseek: false,
      elevenlabs: false,
      gemini: false,
    },
  },
};

// Action types
const actionTypes = {
  SET_CONFIG: 'SET_CONFIG',
  SET_UI_PREFERENCE: 'SET_UI_PREFERENCE',
  START_GENERATION: 'START_GENERATION',
  UPDATE_PROGRESS: 'UPDATE_PROGRESS',
  SET_RESULT: 'SET_RESULT',
  SET_ERROR: 'SET_ERROR',
  RESET_GENERATION: 'RESET_GENERATION',
  SET_RECENT_VIDEOS: 'SET_RECENT_VIDEOS',
  UPDATE_SYSTEM_STATUS: 'UPDATE_SYSTEM_STATUS',
};

// Reducer function
function videoGeneratorReducer(state, action) {
  switch (action.type) {
    case actionTypes.SET_CONFIG:
      return {
        ...state,
        config: { ...state.config, ...action.payload },
      };
    
    case actionTypes.SET_UI_PREFERENCE:
      return {
        ...state,
        [action.key]: action.value,
      };
    
    case actionTypes.START_GENERATION:
      return {
        ...state,
        isGenerating: true,
        generationProgress: 0,
        generationStatus: 'Initializing...',
        currentResult: null,
      };
    
    case actionTypes.UPDATE_PROGRESS:
      return {
        ...state,
        generationProgress: action.progress,
        generationStatus: action.status || state.generationStatus,
      };
    
    case actionTypes.SET_RESULT:
      return {
        ...state,
        isGenerating: false,
        currentResult: action.payload,
        recentVideos: [action.payload, ...state.recentVideos.slice(0, 4)],
      };
    
    case actionTypes.SET_ERROR:
      return {
        ...state,
        isGenerating: false,
        generationProgress: 0,
        generationStatus: '',
        error: action.payload,
      };
    
    case actionTypes.RESET_GENERATION:
      return {
        ...state,
        isGenerating: false,
        generationProgress: 0,
        generationStatus: '',
        error: null,
      };
    
    case actionTypes.SET_RECENT_VIDEOS:
      return {
        ...state,
        recentVideos: action.payload,
      };
    
    case actionTypes.UPDATE_SYSTEM_STATUS:
      return {
        ...state,
        systemStatus: { ...state.systemStatus, ...action.payload },
      };
    
    default:
      return state;
  }
}

// Create context
const VideoGeneratorContext = createContext();

// Provider component
export function VideoGeneratorProvider({ children }) {
  const [state, dispatch] = useReducer(videoGeneratorReducer, initialState);

  // Load configuration from localStorage on mount
  useEffect(() => {
    const savedConfig = localStorage.getItem('videoGeneratorConfig');
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        dispatch({ type: actionTypes.SET_CONFIG, payload: config });
      } catch (error) {
        console.error('Failed to load saved configuration:', error);
      }
    }
  }, []);

  // Save configuration to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('videoGeneratorConfig', JSON.stringify(state.config));
    
    // Update API key status
    dispatch({
      type: actionTypes.UPDATE_SYSTEM_STATUS,
      payload: {
        apiKeys: {
          openai: !!state.config.openaiApiKey,
          deepseek: !!state.config.deepseekApiKey,
          gemini: !!state.config.geminiApiKey,
        },
      },
    });
  }, [state.config]);

  // Action creators
  const actions = {
    setConfig: (config) => {
      dispatch({ type: actionTypes.SET_CONFIG, payload: config });
    },
    
    setUIPreference: (key, value) => {
      dispatch({ type: actionTypes.SET_UI_PREFERENCE, key, value });
    },
    
    startGeneration: () => {
      dispatch({ type: actionTypes.START_GENERATION });
    },
    
    updateProgress: (progress, status) => {
      dispatch({ type: actionTypes.UPDATE_PROGRESS, progress, status });
    },
    
    setResult: (result) => {
      dispatch({ type: actionTypes.SET_RESULT, payload: result });
    },
    
    setError: (error) => {
      dispatch({ type: actionTypes.SET_ERROR, payload: error });
    },
    
    resetGeneration: () => {
      dispatch({ type: actionTypes.RESET_GENERATION });
    },
    
    loadRecentVideos: async () => {
      try {
        const videos = await videoGeneratorAPI.getRecentVideos();
        dispatch({ type: actionTypes.SET_RECENT_VIDEOS, payload: videos });
      } catch (error) {
        console.error('Failed to load recent videos:', error);
      }
    },
    
    checkSystemStatus: async () => {
      try {
        const status = await videoGeneratorAPI.getSystemStatus();
        dispatch({ type: actionTypes.UPDATE_SYSTEM_STATUS, payload: status });
      } catch (error) {
        console.error('Failed to check system status:', error);
      }
    },
    
    generateVideo: async (prompt, additionalContext = '') => {
      dispatch({ type: actionTypes.START_GENERATION });
      
      try {
        const payload = {
          prompt: typeof prompt === 'string' ? prompt : prompt.topic,
          additionalContext: typeof prompt === 'object' ? prompt.additionalContext || additionalContext : additionalContext,
          config: {
            ...state.config,
            // Add font customization to config so backend can access it
            fontStyle: typeof prompt === 'object' ? prompt.fontStyle : 'Sans-serif (Modern)',
            textSize: typeof prompt === 'object' ? prompt.textSize : 'Medium',
          },
          preferences: {
            targetAudience: typeof prompt === 'object' ? prompt.targetAudience : state.targetAudience,
            includeExamples: typeof prompt === 'object' ? prompt.includeExamples : state.includeExamples,
            includeAnalogies: typeof prompt === 'object' ? prompt.includeAnalogies : state.includeAnalogies,
            includeMisconceptions: state.includeMisconceptions,
            teachingStyle: typeof prompt === 'object' ? prompt.teachingStyle : 'Conversational',
            selectedVoice: typeof prompt === 'object' ? prompt.selectedVoice : 'alice',
            selectedMusic: typeof prompt === 'object' ? prompt.selectedMusic : 'none',
          },
        };

        // Start video generation with progress tracking
        const result = await videoGeneratorAPI.generateVideo(
          payload,
          (progress, status) => {
            dispatch({ type: actionTypes.UPDATE_PROGRESS, progress, status });
          }
        );

        dispatch({ type: actionTypes.SET_RESULT, payload: result });
        return result;
      } catch (error) {
        dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
        throw error;
      }
    },
  };

  const value = {
    state,
    actions,
  };

  return (
    <VideoGeneratorContext.Provider value={value}>
      {children}
    </VideoGeneratorContext.Provider>
  );
}

// Hook to use the context
export function useVideoGenerator() {
  const context = useContext(VideoGeneratorContext);
  if (!context) {
    throw new Error('useVideoGenerator must be used within a VideoGeneratorProvider');
  }
  return context;
}