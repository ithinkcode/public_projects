import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 300000, // 5 minutes for video generation
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add timestamp to prevent caching
    config.params = {
      ...config.params,
      _t: Date.now(),
    };
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      const message = error.response.data?.error || error.response.data?.message || 'Server error occurred';
      return Promise.reject(new Error(message));
    } else if (error.request) {
      // Request was made but no response received
      return Promise.reject(new Error('No response from server. Please check if the backend is running.'));
    } else {
      // Something else happened
      return Promise.reject(new Error(error.message || 'An unexpected error occurred'));
    }
  }
);

export const videoGeneratorAPI = {
  /**
   * Generate educational video from prompt
   * @param {Object} payload - Generation parameters
   * @param {Function} onProgress - Progress callback function
   * @returns {Promise<Object>} Generation result
   */
  async generateVideo(payload, onProgress = null) {
    try {
      // For long-running tasks, we'll use Server-Sent Events or polling
      const response = await api.post('/generate-video', payload);
      const { taskId } = response.data;

      // Poll for progress if task ID is returned
      if (taskId && onProgress) {
        return await this.pollGenerationProgress(taskId, onProgress);
      }

      // If immediate response (for testing/development)
      return response.data;
    } catch (error) {
      throw new Error(`Video generation failed: ${error.message}`);
    }
  },

  /**
   * Generate educational video with logo file
   * @param {Object} payload - Generation parameters
   * @param {File} logoFile - Logo file (optional)
   * @param {Function} onProgress - Progress callback function
   * @returns {Promise<Object>} Generation result
   */
  async generateVideoWithLogo(payload, logoFile = null, onProgress = null) {
    try {
      let response;
      
      if (logoFile) {
        // Use FormData for file upload
        const formData = new FormData();
        formData.append('logoFile', logoFile);
        formData.append('payload', JSON.stringify(payload));
        
        response = await api.post('/generate-video-with-logo', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        // Use regular JSON request
        response = await api.post('/generate-video', payload);
      }
      
      const { taskId } = response.data;

      // Poll for progress if task ID is returned
      if (taskId && onProgress) {
        return await this.pollGenerationProgress(taskId, onProgress);
      }

      // If immediate response (for testing/development)
      return response.data;
    } catch (error) {
      throw new Error(`Video generation failed: ${error.message}`);
    }
  },

  /**
   * Poll generation progress using task ID
   * @param {string} taskId - Task identifier
   * @param {Function} onProgress - Progress callback
   * @returns {Promise<Object>} Final result
   */
  async pollGenerationProgress(taskId, onProgress) {
    const pollInterval = 2000; // 2 seconds
    const maxAttempts = 300; // 10 minutes maximum
    let attempts = 0;

    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          attempts++;
          
          if (attempts > maxAttempts) {
            reject(new Error('Video generation timeout'));
            return;
          }

          const response = await api.get(`/generation-status/${taskId}`);
          const { status, progress, message, result, error } = response.data;

          // Update progress
          if (onProgress) {
            onProgress(progress || 0, message || status);
          }

          switch (status) {
            case 'completed':
              resolve(result);
              break;
            
            case 'failed':
              reject(new Error(error || 'Generation failed'));
              break;
            
            case 'in_progress':
            case 'pending':
              setTimeout(poll, pollInterval);
              break;
            
            default:
              reject(new Error(`Unknown status: ${status}`));
          }
        } catch (error) {
          reject(error);
        }
      };

      poll();
    });
  },

  /**
   * Get recent videos
   * @returns {Promise<Array>} List of recent videos
   */
  async getRecentVideos() {
    try {
      const response = await api.get('/recent-videos');
      return response.data.videos || [];
    } catch (error) {
      console.error('Failed to fetch recent videos:', error);
      return [];
    }
  },

  /**
   * Get system status and dependencies
   * @returns {Promise<Object>} System status
   */
  async getSystemStatus() {
    try {
      const response = await api.get('/system-status');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch system status:', error);
      return {
        dependencies: {},
        apiKeys: { openai: false, deepseek: false, gemini: false },
      };
    }
  },

  /**
   * Download video file
   * @param {string} videoPath - Path to video file
   * @returns {Promise<Blob>} Video file blob
   */
  async downloadVideo(videoPath) {
    try {
      const response = await api.get(`/download-video`, {
        params: { path: videoPath },
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw new Error(`Download failed: ${error.message}`);
    }
  },

  /**
   * Download PowerPoint presentation
   * @param {string} presentationPath - Path to presentation file
   * @returns {Promise<Blob>} Presentation file blob
   */
  async downloadPresentation(presentationPath) {
    try {
      const response = await api.get(`/download-presentation`, {
        params: { path: presentationPath },
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw new Error(`Download failed: ${error.message}`);
    }
  },

  /**
   * Download script JSON
   * @param {string} scriptPath - Path to script file
   * @returns {Promise<Blob>} Script file blob
   */
  async downloadScript(scriptPath) {
    try {
      const response = await api.get(`/download-script`, {
        params: { path: scriptPath },
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw new Error(`Download failed: ${error.message}`);
    }
  },

  /**
   * Get video metadata
   * @param {string} videoPath - Path to video file
   * @returns {Promise<Object>} Video metadata
   */
  async getVideoMetadata(videoPath) {
    try {
      const response = await api.get(`/video-metadata`, {
        params: { path: videoPath },
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get metadata: ${error.message}`);
    }
  },

  /**
   * Validate API keys
   * @param {Object} apiKeys - API keys to validate
   * @returns {Promise<Object>} Validation results
   */
  async validateApiKeys(apiKeys) {
    try {
      const response = await api.post('/validate-api-keys', apiKeys);
      return response.data;
    } catch (error) {
      throw new Error(`API key validation failed: ${error.message}`);
    }
  },

  /**
   * Get example prompts
   * @returns {Promise<Array>} List of example prompts
   */
  async getExamplePrompts() {
    try {
      const response = await api.get('/example-prompts');
      return response.data.prompts || [];
    } catch (error) {
      console.error('Failed to fetch example prompts:', error);
      // Return default prompts as fallback
      return [
        {
          title: "Technical Programming Concept",
          prompt: "What is Python programming and why is it popular for beginners?",
          description: "Perfect for explaining programming concepts with practical examples"
        },
        {
          title: "Science Concept",
          prompt: "Explain HTML in simple terms with real-world examples",
          description: "Great for making complex scientific topics accessible"
        },
        {
          title: "Technology Explanation",
          prompt: "How does artificial intelligence work? Break it down for non-technical people.",
          description: "Ideal for explaining modern technology concepts"
        },
        {
          title: "Web Development",
          prompt: "What is HTML and how does it create web pages? Include examples.",
          description: "Comprehensive tutorial format with clear progression"
        },
        {
          title: "Math Concept",
          prompt: "Explain the Pythagorean theorem with visual examples and real-world applications",
          description: "Mathematical concepts with practical applications"
        }
      ];
    }
  },

  /**
   * Upload logo file
   * @param {File} logoFile - Logo file to upload
   * @param {string} topic - Topic for naming
   * @returns {Promise<string>} Logo file path
   */
  async uploadLogo(logoFile, topic) {
    try {
      const formData = new FormData();
      formData.append('logo', logoFile);
      formData.append('topic', topic);
      
      const response = await api.post('/upload-logo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      return response.data.logoPath;
    } catch (error) {
      throw new Error(`Logo upload failed: ${error.message}`);
    }
  },

  /**
   * Health check for backend
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      return { status: 'error', message: error.message };
    }
  },
};

export default api;