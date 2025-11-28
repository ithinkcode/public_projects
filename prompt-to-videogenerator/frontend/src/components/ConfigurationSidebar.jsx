// REDESIGNED ConfigurationSidebar.jsx - Modern Design System
import React, { useState } from 'react';
import { 
  X, 
  Key, 
  Mic, 
  Target, 
  Folder, 
  Eye, 
  EyeOff,
  Settings,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { useVideoGenerator } from '../contexts/VideoGeneratorContext';

const ConfigurationSidebar = ({ isOpen, onClose }) => {
  const { state, actions } = useVideoGenerator();
  const [showApiKeys, setShowApiKeys] = useState({
    openai: false,
    deepseek: false,
    elevenlabs: false,
    gemini: false
  });
  const [collapsedSections, setCollapsedSections] = useState({});

  const updateConfig = (key, value) => {
    actions.setConfig({ [key]: value });
  };

  const updateUIPreference = (key, value) => {
    actions.setUIPreference(key, value);
  };

  const toggleApiKeyVisibility = (keyName) => {
    setShowApiKeys(prev => ({
      ...prev,
      [keyName]: !prev[keyName]
    }));
  };

  const toggleSection = (sectionName) => {
    setCollapsedSections(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  const getApiKeyStatus = (keyName) => {
    // Check if API key exists in config first (immediate feedback)
    const configKeyMap = {
      'openai': 'openaiApiKey',
      'deepseek': 'deepseekApiKey', 
      'elevenlabs': 'elevenlabsApiKey',
      'gemini': 'geminiApiKey'
    };
    
    const configKey = configKeyMap[keyName];
    const hasConfigKey = state.config?.[configKey]?.trim();
    
    // Fallback to system status for validation
    const hasValidatedKey = state.systemStatus?.apiKeys?.[keyName];
    
    return (hasConfigKey || hasValidatedKey) ? 'valid' : 'missing';
  };

  const getCompletionPercentage = () => {
    const total = 6; // Total required fields
    let completed = 0;
    if (state.config.deepseekApiKey) completed++;
    if (state.config.openaiApiKey) completed++;
    if (state.config.elevenlabsApiKey) completed++;
    if (state.config.voiceType) completed++;
    if (state.config.voiceEmotion) completed++;
    if (state.targetAudience) completed++;
    return Math.round((completed / total) * 100);
  };

  const ConfigSection = ({ title, icon: Icon, iconColor, children, sectionKey, required = false, description, status = 'idle' }) => {
    const isCollapsed = collapsedSections[sectionKey];
    
    const getStatusIcon = () => {
      switch (status) {
        case 'completed':
          return <CheckCircle className="h-4 w-4 text-success-600" />;
        case 'warning':
          return <AlertCircle className="h-4 w-4 text-warning-600" />;
        case 'error':
          return <AlertCircle className="h-4 w-4 text-error-600" />;
        default:
          return null;
      }
    };
    
    return (
      <div className="card overflow-hidden animate-fade-in hover:shadow-card-hover transition-all duration-300">
        <button
          onClick={() => toggleSection(sectionKey)}
          className="w-full flex items-center justify-between p-5 hover:bg-gradient-to-r hover:from-gray-50 hover:to-background-secondary transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-inset"
          aria-expanded={!isCollapsed}
          aria-controls={`section-${sectionKey}`}
        >
          <div className="flex items-center space-x-4">
            <div className={`w-12 h-12 ${iconColor} rounded-xl flex items-center justify-center shadow-card transition-all duration-300 group-hover:scale-110 group-hover:shadow-card-hover relative overflow-hidden`}>
              <Icon className="h-6 w-6 text-white relative z-10" />
              <div className="absolute inset-0 bg-white/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
            <div className="text-left flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="text-body font-semibold text-text-primary group-hover:text-primary-700 transition-colors">
                  {title}
                </h3>
                {getStatusIcon()}
                {required && (
                  <span className="status-indicator status-error text-caption">
                    <span className="status-dot"></span>
                    Required
                  </span>
                )}
              </div>
              {description && (
                <p className="text-body-small text-text-secondary group-hover:text-text-primary transition-colors">{description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${
              status === 'completed' ? 'bg-success-500 animate-pulse' :
              status === 'warning' ? 'bg-warning-500' :
              status === 'error' ? 'bg-error-500' :
              'bg-gray-300'
            }`}></div>
            <ChevronDown className={`h-5 w-5 text-text-muted transition-transform duration-300 group-hover:text-primary-600 ${
              isCollapsed ? '' : 'rotate-180'
            }`} />
          </div>
        </button>
        
        <div 
          id={`section-${sectionKey}`}
          className={`transition-all duration-300 ease-in-out overflow-hidden ${
            isCollapsed ? 'max-h-0 opacity-0' : 'max-h-[800px] opacity-100'
          }`}
          aria-hidden={isCollapsed}
        >
          <div className="p-5 pt-0 space-y-6 border-t border-border-default bg-gradient-to-br from-background-secondary to-gray-50/50">
            {children}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`fixed inset-y-0 left-0 z-50 w-80 bg-background-secondary/95 backdrop-blur-xl shadow-card-elevated border-r border-border-default transform transition-all duration-300 ease-out ${
      isOpen ? 'translate-x-0' : '-translate-x-full'
    } lg:translate-x-0`}>
      
      {/* Redesigned Sidebar Header */}
      <div className="relative h-20 px-6 border-b border-border-default bg-gradient-to-r from-primary-600 via-accent-purple to-primary-600">
        <div className="flex items-center justify-between h-full">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm ring-2 ring-white/20">
              <Settings className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-heading-1 font-bold text-white mb-1">Settings</h2>
              <div className="flex items-center space-x-2">
                <div className="text-caption text-primary-100">
                  {getCompletionPercentage()}% CONFIGURED
                </div>
                <div className={`w-2 h-2 rounded-full ${
                  getCompletionPercentage() === 100 ? 'bg-success-400' : 'bg-warning-400'
                } animate-pulse`}></div>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-2.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-all duration-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        {/* Enhanced Progress bar */}
        <div className="absolute bottom-0 left-0 w-full h-1 bg-white/10">
          <div 
            className="h-full bg-gradient-to-r from-white to-success-300 transition-all duration-700 ease-out"
            style={{ width: `${getCompletionPercentage()}%` }}
          />
        </div>
      </div>

      {/* Redesigned Sidebar Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent bg-gradient-to-b from-background-primary to-gray-50">
        <div className="p-6 space-y-4">
          
          {/* API Configuration Section */}
          <ConfigSection 
            title="API Configuration" 
            icon={Key} 
            iconColor="bg-gradient-to-br from-primary-500 to-primary-600"
            sectionKey="apiKeys"
            required={true}
            description="Connect your AI services for video generation"
            status={state.config?.openaiApiKey && state.config?.deepseekApiKey && state.config?.elevenlabsApiKey ? 'completed' : 'error'}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* ElevenLabs API Key */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Mic className="h-4 w-4 text-purple-600" />
                    </div>
                    <div>
                      <span className="block text-body font-medium text-text-primary">
                        ElevenLabs API Key
                        <span className="text-error-500 ml-1">*</span>
                      </span>
                      <span className="text-body-small text-text-secondary">Voice synthesis</span>
                    </div>
                  </label>
                </div>
                
                <div className="relative">
                  <input
                    type={showApiKeys.elevenlabs ? 'text' : 'password'}
                    value={state.config?.elevenlabsApiKey || ''}
                    onChange={(e) => updateConfig('elevenlabsApiKey', e.target.value)}
                    placeholder="sk_..."
                    className="input-field pr-20 focus:shadow-focus"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center space-x-2 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleApiKeyVisibility('elevenlabs')}
                      className="text-text-muted hover:text-text-primary transition-colors"
                    >
                      {showApiKeys.elevenlabs ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <div className={`w-2 h-2 rounded-full ${
                      getApiKeyStatus('elevenlabs') === 'valid' ? 'bg-success-500 animate-pulse' : 'bg-error-500'
                    }`}></div>
                  </div>
                </div>
                
                <div className={`p-3 rounded-lg border ${
                  getApiKeyStatus('elevenlabs') === 'valid' 
                    ? 'bg-success-50 border-success-200 text-success-800'
                    : 'bg-error-50 border-error-200 text-error-800'
                }`}>
                  <p className="text-body-small flex items-center gap-2">
                    {getApiKeyStatus('elevenlabs') === 'valid' ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    {getApiKeyStatus('elevenlabs') === 'valid' 
                      ? 'Configured'
                      : 'Required'
                    }
                  </p>
                </div>
              </div>

              {/* OpenAI API Key */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-success-100 rounded-lg flex items-center justify-center">
                      <Sparkles className="h-4 w-4 text-success-600" />
                    </div>
                    <div>
                      <span className="block text-body font-medium text-text-primary">
                        OpenAI API Key
                        <span className="text-error-500 ml-1">*</span>
                      </span>
                      <span className="text-body-small text-text-secondary">Image generation</span>
                    </div>
                  </label>
                </div>
                
                <div className="relative">
                  <input
                    type={showApiKeys.openai ? 'text' : 'password'}
                    value={state.config?.openaiApiKey || ''}
                    onChange={(e) => updateConfig('openaiApiKey', e.target.value)}
                    placeholder="sk-..."
                    className="input-field pr-20 focus:shadow-focus"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center space-x-2 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleApiKeyVisibility('openai')}
                      className="text-text-muted hover:text-text-primary transition-colors"
                    >
                      {showApiKeys.openai ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <div className={`w-2 h-2 rounded-full ${
                      getApiKeyStatus('openai') === 'valid' ? 'bg-success-500 animate-pulse' : 'bg-error-500'
                    }`}></div>
                  </div>
                </div>
                
                <div className={`p-3 rounded-lg border ${
                  getApiKeyStatus('openai') === 'valid' 
                    ? 'bg-success-50 border-success-200 text-success-800'
                    : 'bg-error-50 border-error-200 text-error-800'
                }`}>
                  <p className="text-body-small flex items-center gap-2">
                    {getApiKeyStatus('openai') === 'valid' ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    {getApiKeyStatus('openai') === 'valid' 
                      ? 'Configured'
                      : 'Required'
                    }
                  </p>
                </div>
              </div>

              {/* DeepSeek API Key */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Sparkles className="h-4 w-4 text-primary-600" />
                    </div>
                    <div>
                      <span className="block text-body font-medium text-text-primary">
                        DeepSeek API Key
                        <span className="text-error-500 ml-1">*</span>
                      </span>
                      <span className="text-body-small text-text-secondary">Content generation</span>
                    </div>
                  </label>
                </div>
                
                <div className="relative">
                  <input
                    type={showApiKeys.deepseek ? 'text' : 'password'}
                    value={state.config?.deepseekApiKey || ''}
                    onChange={(e) => updateConfig('deepseekApiKey', e.target.value)}
                    placeholder="sk-..."
                    className="input-field pr-20 focus:shadow-focus"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center space-x-2 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleApiKeyVisibility('deepseek')}
                      className="text-text-muted hover:text-text-primary transition-colors"
                    >
                      {showApiKeys.deepseek ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <div className={`w-2 h-2 rounded-full ${
                      getApiKeyStatus('deepseek') === 'valid' ? 'bg-success-500 animate-pulse' : 'bg-error-500'
                    }`}></div>
                  </div>
                </div>
                
                <div className={`p-3 rounded-lg border ${
                  getApiKeyStatus('deepseek') === 'valid' 
                    ? 'bg-success-50 border-success-200 text-success-800'
                    : 'bg-error-50 border-error-200 text-error-800'
                }`}>
                  <p className="text-body-small flex items-center gap-2">
                    {getApiKeyStatus('deepseek') === 'valid' ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    {getApiKeyStatus('deepseek') === 'valid' 
                      ? 'Configured'
                      : 'Required'
                    }
                  </p>
                </div>
              </div>

              
            </div>

          </ConfigSection>

          {/* Voice & Quality Settings */}
          <ConfigSection 
            title="Voice & Quality" 
            icon={Mic} 
            iconColor="bg-gradient-to-br from-accent-emerald to-success-600"
            sectionKey="voice"
            description="Customize audio narration and output quality"
            status={state.config?.voiceType && state.config?.voiceEmotion ? 'completed' : 'warning'}
          >
            <div className="space-y-4">
              {/* Voice Selection with Enhanced Visual Selectors */}
              <div>
                <label className="block text-body font-semibold text-text-primary mb-4">
                  Voice Type
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => updateConfig('voiceType', 'FEMALE')}
                    className={`group p-6 rounded-xl border-2 transition-all duration-300 text-center hover:shadow-card hover:-translate-y-1 ${
                      state.config?.voiceType === 'FEMALE' || !state.config?.voiceType
                        ? 'border-primary-500 bg-gradient-to-br from-primary-50 to-primary-100 text-primary-700 shadow-card'
                        : 'border-border-default bg-background-secondary text-text-secondary hover:border-primary-300 hover:bg-primary-50'
                    }`}
                    aria-pressed={state.config?.voiceType === 'FEMALE' || !state.config?.voiceType}
                  >
                    <div className={`w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                      state.config?.voiceType === 'FEMALE' || !state.config?.voiceType
                        ? 'bg-gradient-to-br from-primary-100 to-primary-200 shadow-card'
                        : 'bg-gray-100'
                    }`}>
                      <span className="text-xl">👩</span>
                    </div>
                    <span className="text-body-small font-semibold">Female Voice</span>
                    <div className="text-caption text-text-muted mt-1">Professional & Clear</div>
                  </button>
                  
                  <button
                    onClick={() => updateConfig('voiceType', 'MALE')}
                    className={`group p-6 rounded-xl border-2 transition-all duration-300 text-center hover:shadow-card hover:-translate-y-1 ${
                      state.config?.voiceType === 'MALE'
                        ? 'border-primary-500 bg-gradient-to-br from-primary-50 to-primary-100 text-primary-700 shadow-card'
                        : 'border-border-default bg-background-secondary text-text-secondary hover:border-primary-300 hover:bg-primary-50'
                    }`}
                    aria-pressed={state.config?.voiceType === 'MALE'}
                  >
                    <div className={`w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center transition-all duration-300 group-hover:scale-110 ${
                      state.config?.voiceType === 'MALE'
                        ? 'bg-gradient-to-br from-primary-100 to-primary-200 shadow-card'
                        : 'bg-gray-100'
                    }`}>
                      <span className="text-xl">👨</span>
                    </div>
                    <span className="text-body-small font-semibold">Male Voice</span>
                    <div className="text-caption text-text-muted mt-1">Authoritative & Warm</div>
                  </button>
                </div>
              </div>

              {/* Voice Emotion */}
              <div>
                <label className="block text-body font-medium text-text-primary mb-3">
                  Voice Style
                </label>
                <select
                  value={state.config?.voiceEmotion || 'professional'}
                  onChange={(e) => updateConfig('voiceEmotion', e.target.value)}
                  className="select-field focus:shadow-focus"
                >
                  <option value="professional">🎯 Professional</option>
                  <option value="enthusiastic">⚡ Enthusiastic</option>
                  <option value="warm">🤗 Warm & Friendly</option>
                </select>
              </div>
              
              {/* Preview Button */}
              <button className="btn btn-secondary w-full">
                <Mic className="h-4 w-4 mr-2" />
                Preview Voice
              </button>
            </div>
          </ConfigSection>

          {/* Learning Preferences - Redesigned */}
          <ConfigSection 
            title="Learning Preferences" 
            icon={Target} 
            iconColor="bg-gradient-to-br from-accent-purple to-primary-700"
            sectionKey="advanced"
            description="Customize educational approach and content style"
            status={state.targetAudience ? 'completed' : 'idle'}
          >
            <div className="space-y-5">
              {/* Audience Selection with Personas */}
              <div>
                <label className="block text-body font-medium text-text-primary mb-3">
                  Target Audience
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { value: 'Beginners', emoji: '🌱', desc: 'New to the topic' },
                    { value: 'Students', emoji: '🎓', desc: 'Academic learners' },
                    { value: 'Professionals', emoji: '💼', desc: 'Industry experts' },
                  ].map((audience) => (
                    <button
                      key={audience.value}
                      onClick={() => updateUIPreference('targetAudience', audience.value)}
                      className={`p-3 rounded-lg border-2 transition-all duration-200 text-left ${
                        state.targetAudience === audience.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-border-default bg-background-secondary hover:border-border-hover'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-xl">{audience.emoji}</span>
                        <div>
                          <span className="text-body-small font-medium text-text-primary block">{audience.value}</span>
                          <span className="text-caption text-text-muted">{audience.desc}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Content Enhancement Toggles */}
              <div className="space-y-3">
                <h4 className="text-body font-medium text-text-primary">Content Enhancement</h4>
                
                <div className="space-y-3">
                  <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg hover:bg-primary-50 transition-colors group">
                    <input
                      type="checkbox"
                      checked={state.includeExamples}
                      onChange={(e) => updateUIPreference('includeExamples', e.target.checked)}
                      className="checkbox-field mt-1"
                    />
                    <div>
                      <span className="text-body-small font-medium text-text-primary group-hover:text-primary-700 block">
                        Real-world Examples
                      </span>
                      <span className="text-caption text-text-secondary">
                        Include practical applications and use cases
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg hover:bg-primary-50 transition-colors group">
                    <input
                      type="checkbox"
                      checked={state.includeAnalogies}
                      onChange={(e) => updateUIPreference('includeAnalogies', e.target.checked)}
                      className="checkbox-field mt-1"
                    />
                    <div>
                      <span className="text-body-small font-medium text-text-primary group-hover:text-primary-700 block">
                        Analogies & Metaphors
                      </span>
                      <span className="text-caption text-text-secondary">
                        Make complex concepts more relatable
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg hover:bg-primary-50 transition-colors group">
                    <input
                      type="checkbox"
                      checked={state.includeMisconceptions}
                      onChange={(e) => updateUIPreference('includeMisconceptions', e.target.checked)}
                      className="checkbox-field mt-1"
                    />
                    <div>
                      <span className="text-body-small font-medium text-text-primary group-hover:text-primary-700 block">
                        Common Misconceptions
                      </span>
                      <span className="text-caption text-text-secondary">
                        Address frequent mistakes and confusion
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </ConfigSection>

          {/* System Status - New Section */}
          <ConfigSection 
            title="System Status" 
            icon={CheckCircle} 
            iconColor="bg-gradient-to-br from-warning-500 to-warning-600"
            sectionKey="system"
            description="Health indicators and system monitoring"
            status="completed"
          >
            <div className="space-y-4">
              {/* Health Indicators */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-success-50 border border-success-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse"></div>
                    <span className="text-body-small font-medium text-success-800">API Status</span>
                  </div>
                  <span className="text-caption text-success-600">Connected</span>
                </div>
                
                <div className="p-3 bg-primary-50 border border-primary-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                    <span className="text-body-small font-medium text-primary-800">Storage</span>
                  </div>
                  <span className="text-caption text-primary-600">Available</span>
                </div>
              </div>
              
              {/* Usage Metrics */}
              <div>
                <label className="block text-body-small font-medium text-text-primary mb-2">
                  Monthly Usage
                </label>
                <div className="progress-bar mb-2">
                  <div className="progress-fill" style={{width: '35%'}}></div>
                </div>
                <div className="flex justify-between text-caption text-text-muted">
                  <span>35 videos created</span>
                  <span>65 remaining</span>
                </div>
              </div>
              
              {/* Output Directory */}
              <div>
                <label className="block text-body-small font-medium text-text-primary mb-2">
                  Output Directory
                </label>
                <input
                  type="text"
                  value={state.config?.outputDir || './educational_videos_output'}
                  onChange={(e) => updateConfig('outputDir', e.target.value)}
                  placeholder="./educational_videos_output"
                  className="input-field focus:shadow-focus"
                />
                <p className="text-caption text-text-secondary mt-1">Where your generated videos will be saved</p>
              </div>
              
              {/* Refresh Button */}
              <button className="btn btn-ghost w-full">
                <CheckCircle className="h-4 w-4 mr-2" />
                Refresh Status
              </button>
            </div>
          </ConfigSection>

        </div>
      </div>
    </div>
  );
};

export default ConfigurationSidebar;