import React, { useState } from 'react';
import { 
  Play, 
  Target, 
  Clock, 
  Sparkles, 
  GraduationCap, 
  BookOpen, 
  Users, 
  Settings,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Calculator,
  Dna,
  Atom,
  Microscope,
  Brain,
  Globe,
  Pi,
  Zap, 
  PieChart,
  Key,
  Eye,
  EyeOff,
  Mic,
  Palette,
  Volume2,
  Image,
  Wand2,
  Upload,
  Music,
  Type,
  GraduationCap as TeachingIcon
} from 'lucide-react';
import Galaxy3DBackground from './Galaxy3DBackground';
import { useVideoGenerator } from '../contexts/VideoGeneratorContext';
import VoiceSelector from './VoiceSelector';
import BackgroundMusicSelector from './BackgroundMusicSelector';

const HeroSection = ({ onGenerate }) => {
  const { state, actions } = useVideoGenerator();

  // Helper function to get font family for styling the dropdown
  const getFontFamilyForStyle = (style) => {
    const fontMap = {
      'Sans-serif (Modern)': 'system-ui, -apple-system, sans-serif',
      'Serif (Traditional)': 'Georgia, Times, serif',
      'Roboto (Clean)': 'Roboto, system-ui, sans-serif',
      'Open Sans (Friendly)': 'Open Sans, system-ui, sans-serif',
      'Montserrat (Bold)': 'Montserrat, system-ui, sans-serif',
      'Lato (Professional)': 'Lato, system-ui, sans-serif',
      'Poppins (Rounded)': 'Poppins, system-ui, sans-serif'
    };
    return fontMap[style] || 'system-ui, sans-serif';
  };
  const [topic, setTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState('Middle School');
  const [complexityLevel, setComplexityLevel] = useState(50);
  const [videoLength, setVideoLength] = useState('5-7min');
  const [selectedVoice, setSelectedVoice] = useState('alice');
  const [voiceSpeed, setVoiceSpeed] = useState('Normal');
  const [teachingStyle, setTeachingStyle] = useState('Professional');
  const [selectedMusic, setSelectedMusic] = useState('none');
  const [musicVolume, setMusicVolume] = useState('Medium');
  const [fontStyle, setFontStyle] = useState('Sans-serif (Modern)');
  const [textSize, setTextSize] = useState('Medium');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPosition, setLogoPosition] = useState('None');
  const [logoSize, setLogoSize] = useState('Small');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showApiKeys, setShowApiKeys] = useState({
    openai: false,
    deepseek: false,
    elevenlabs: false
  });

  const audienceOptions = [
    { value: 'Elementary', label: 'Elementary School', description: 'Ages 5-10' },
    { value: 'Middle School', label: 'Middle School', description: 'Ages 11-13' },
    { value: 'High School', label: 'High School', description: 'Ages 14-18' },
    { value: 'College', label: 'College', description: 'Ages 18+' },
    { value: 'Adult', label: 'Adult Learners', description: 'Professional' },
  ];

  const lengthOptions = [
    { value: '2-3min', label: '2-3 min', description: 'Quick Overview' },
    { value: '5-7min', label: '5-7 min', description: 'Standard Explanation' },
    { value: '10-12min', label: '10-12 min', description: 'Deep Dive' },
    { value: 'custom', label: 'Custom', description: 'Specify Length' },
  ];

  const exampleTopics = [
    {
      text: "Explain HTML",
      category: "Science",
      audience: "Middle School"
    },
    {
      text: "How machine learning algorithms work for beginners",
      category: "Technology", 
      audience: "Adult"
    },
    {
      text: "The water cycle and its impact on weather patterns",
      category: "Environment",
      audience: "Elementary"
    },
    {
      text: "Cryptocurrency and blockchain technology",
      category: "Finance",
      audience: "College"
    }
  ];

  const handleLogoUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      setLogoFile(file);
    } else {
      alert('Please select a valid image file');
      event.target.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (topic.trim()) {
      onGenerate({
        topic,
        targetAudience,
        complexityLevel,
        videoLength,
        selectedVoice,
        voiceSpeed,
        teachingStyle,
        selectedMusic,
        musicVolume,
        fontStyle,
        textSize,
        logoFile,
        logoPosition,
        logoSize
      });
    }
  };

  const getComplexityLabel = (level) => {
    if (level < 25) return 'Beginner';
    if (level < 50) return 'Intermediate';
    if (level < 75) return 'Advanced';
    return 'Expert';
  };

  return (
    <section className="platform-section relative overflow-hidden" style={{
      background: 'radial-gradient(ellipse at top, #0f0f23 0%, #1a1a2e 25%, #16213e 50%, #0e1b3c 75%, #0a0e27 100%)',
      minHeight: '100vh'
    }}>
      <Galaxy3DBackground variant="hero" />
      
      {/* Floating Educational Planets in Background */}
      <div className="hidden lg:block absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 1 }}>
        {[
          { Icon: Atom, color: 'from-cyan-500/40 to-cyan-700/60',  position: { x: '10%', y: '15%' }, delay: 0 },
          { Icon: Dna, color: 'from-green-500/40 to-blue-700/60', position: { x: '85%', y: '20%' }, delay: 3 },
          { Icon: Pi, color: 'from-red-500/40 to-blue-700/60', position: { x: '15%', y: '75%' }, delay: 6 },
          { Icon: GraduationCap, color: 'from-purple-500/40 to-blue-700/60', position: { x: '90%', y: '70%' }, delay: 9 },
          { Icon: BookOpen, color: 'from-orange-500/40 to-blue-700/60', position: { x: '5%', y: '45%' }, delay: 12 },
          { Icon: Calculator, color: 'from-blue-500/40 to-blue-700/60', position: { x: '92%', y: '40%' }, delay: 15 },
          { Icon: Microscope, color: 'from-indigo-500/40 to-blue-700/60', position: { x: '20%', y: '10%' }, delay: 18 },
          { Icon: Brain, color: 'from-pink-500/40 to-blue-700/60', position: { x: '8%', y: '65%' }, delay: 24 },

          { Icon: Lightbulb, color: 'from-yellow-500/40 to-blue-700/60', position: { x: '75%', y: '85%' }, delay: 21 },
          { Icon: Globe, color: 'from-teal-500/40 to-blue-700/60', position: { x: '88%', y: '12%' }, delay: 27 }
        ].map((planet, index) => {
          const { Icon, color, position, delay } = planet;
          const animationDuration = 20 + Math.random() * 20; // 20-40 seconds
          const isClockwise = index % 2 === 0;
          
          return (
            <div
              key={`bg-planet-${index}`}
              className="absolute"
              style={{
                left: position.x,
                top: position.y,
                zIndex: 1,
                animation: `bgOrbit${isClockwise ? 'CW' : 'CCW'} ${animationDuration}s ease-in-out infinite`,
                animationDelay: `${delay}s`
              }}
            >
              {/* Transparent 3D Planet Sphere */}
              <div
                className={`relative bg-gradient-to-br ${color} rounded-full flex items-center justify-center transform-gpu backdrop-blur-sm`}
                style={{
                  width: '60px',
                  height: '60px',
                  opacity: 0.6,
                  boxShadow: `
                    0 8px 32px rgba(0, 0, 0, 0.1),
                    inset -4px -4px 8px rgba(0, 0, 0, 0.1),
                    inset 4px 4px 8px rgba(255, 255, 255, 0.05)
                  `,
                  filter: 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.1)) blur(0.5px)',
                  animation: `bgPlanetRotate ${15 + Math.random() * 15}s linear infinite`
                }}
              >
                {/* Transparent Surface Effects */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/10 via-transparent to-black/10"></div>
                
                {/* Subtle Atmospheric Glow */}
                <div 
                  className="absolute inset-0 rounded-full opacity-20"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.3) 0%, transparent 60%)`,
                    filter: 'blur(2px)'
                  }}
                ></div>
                
                {/* Educational Icon - Transparent */}
                <Icon 
                  className="relative z-10 text-white/80 drop-shadow-sm" 
                  size={24}
                  style={{
                    filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))'
                  }}
                />
                
                {/* Transparent Glow Ring */}
                <div 
                  className="absolute inset-0 rounded-full border border-white/5"
                  style={{
                    transform: 'scale(1.1)',
                    boxShadow: '0 0 12px rgba(255, 255, 255, 0.05)',
                    animation: `bgRingPulse ${8 + Math.random() * 12}s ease-in-out infinite`
                  }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Google Fonts for Font Preview */}
      <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500&family=Open+Sans:wght@400;500&family=Montserrat:wght@400;600&family=Lato:wght@400;500&family=Poppins:wght@400;500&display=swap" rel="stylesheet" />
      
      {/* CSS Animations for Background Planets */}
      <style jsx>{`
        @keyframes bgOrbitCW {
          0% { transform: rotate(0deg) translateX(40px) rotate(0deg); }
          100% { transform: rotate(360deg) translateX(40px) rotate(-360deg); }
        }
        
        @keyframes bgOrbitCCW {
          0% { transform: rotate(0deg) translateX(40px) rotate(0deg); }
          100% { transform: rotate(-360deg) translateX(40px) rotate(360deg); }
        }
        
        @keyframes bgPlanetRotate {
          0% { transform: rotateY(0deg) rotateX(10deg); }
          100% { transform: rotateY(360deg) rotateX(10deg); }
        }
        
        @keyframes bgRingPulse {
          0%, 100% { opacity: 0.05; transform: scale(1.1); }
          50% { opacity: 0.15; transform: scale(1.15); }
        }
        
        /* Hide on tablets and mobile */
        @media (max-width: 1023px) {
          .bg-educational-planets {
            display: none !important;
          }
        }
      `}</style>
      
      <div className="card-container py-16 lg:py-24 relative" style={{ zIndex: 10 }}>
        {/* Hero Content */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-8 bg-gradient-to-br from-primary-800 via-secondary-700 to-accent-600 rounded-2xl shadow-xl">
            <Play className="h-8 w-8 text-white" />
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Create Engaging
            <span className="block bg-gradient-to-r from-purple-300 via-blue-300 to-teal-300 bg-clip-text text-transparent">
              Educational Videos
            </span>
          </h1>
          
          <p className="text-xl text-gray-300 max-w-3xl mx-auto leading-relaxed mb-8">
            Transform any concept into compelling learning content with AI-powered script generation, 
            professional narration, and stunning visuals.
          </p>

          {/* Quick Stats */}
          <div className="flex flex-wrap justify-center gap-6 mb-12">
            <div className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl shadow-sm border border-white/20">
              <Clock className="h-4 w-4 text-indigo-300" />
              <span className="text-sm font-medium text-white">5 min creation</span>
            </div>
            <div className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl shadow-sm border border-white/20">
              <Users className="h-4 w-4 text-blue-300" />
              <span className="text-sm font-medium text-white">Any audience</span>
            </div>
            <div className="flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-xl shadow-sm border border-white/20">
              <Sparkles className="h-4 w-4 text-purple-300" />
              <span className="text-sm font-medium text-white">AI-powered</span>
            </div>
          </div>
        </div>

        {/* Main Input Card */}
        <div className="standard-card hero-card relative">
            <div className="card-header">
              <div className="flex items-center justify-center space-x-3 mb-2">
                <BookOpen className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-bold">What would you like to teach today?</h2>
              </div>
              <p className="text-muted">Describe your educational topic and we'll create engaging content</p>
            </div>

            <form onSubmit={handleSubmit} className="card-body space-y-8">
              {/* Main Topic Input */}
              <div className="space-y-4">
                <label className="block text-lg font-semibold">
                  <span className="flex items-center space-x-2">
                    <Lightbulb className="h-5 w-5 text-blue-600" />
                    <span>Educational Topic</span>
                  </span>
                </label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Explain HTML for 8th grade students with visual examples and real-world applications"
                  className="w-full px-6 py-4 text-lg bg-white border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 hover:border-gray-300 hover:shadow-md transition-all duration-300 resize-none text-gray-900 placeholder-gray-500"
                  rows={4}
                  maxLength={50}
                />
                <div className="flex justify-between  items-center text-sm text-muted">
                  <span>Be specific about your teaching goals and target audience</span>
                  <span>{topic.length}/50</span>
                </div>
              </div>

              {/* Quick Example Topics */}
              <div className="space-y-4">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <span>Quick Start Examples</span>
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {exampleTopics.map((example, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => {
                        setTopic(example.text);
                        setTargetAudience(example.audience);
                      }}
                      className="p-4 text-left bg-gray-50 hover:bg-gray-100 border border-gray-200 hover:border-blue-300 rounded-xl transition-all duration-300 group hover:shadow-md transform hover:-translate-y-1"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-medium text-blue-600 uppercase tracking-wide">
                          {example.category}
                        </span>
                        <span className="text-xs text-muted">
                          {example.audience}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 group-hover:text-gray-900 leading-relaxed">
                        {example.text}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Configuration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {/* Target Audience */}
                <div className="space-y-3">
                  <label className="block text-base font-semibold">
                    <span className="flex items-center space-x-2">
                      <Target className="h-4 w-4 text-blue-600" />
                      <span>Target Audience</span>
                    </span>
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 hover:border-gray-300 text-gray-900 transition-all duration-300"
                  >
                    {audienceOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label} - {option.description}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Complexity Level */}
                <div className="space-y-3">
                  <label className="block text-base font-semibold">
                    <span className="flex items-center space-x-2">
                      <GraduationCap className="h-4 w-4 text-blue-600" />
                      <span>Complexity Level</span>
                    </span>
                  </label>
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={complexityLevel}
                      onChange={(e) => setComplexityLevel(parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                    />
                    <div className="flex justify-between text-xs text-muted">
                      <span>Beginner</span>
                      <span className="font-medium text-blue-600">{getComplexityLabel(complexityLevel)}</span>
                      <span>Expert</span>
                    </div>
                  </div>
                </div>

                {/* Video Length */}
                <div className="space-y-3">
                  <label className="block text-base font-semibold">
                    <span className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <span>Video Length</span>
                    </span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {lengthOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setVideoLength(option.value)}
                        className={`p-3 text-center border-2 rounded-lg transition-all duration-200 ${
                          videoLength === option.value
                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                            : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                        }`}
                      >
                        <div className="font-medium text-sm">{option.label}</div>
                        <div className="text-xs text-muted">{option.description}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* API Configuration */}
              <div className="space-y-4 p-6 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-center space-x-2 mb-4">
                  <Key className="h-5 w-5 text-amber-600" />
                  <h3 className="text-lg font-semibold text-amber-900">API Configuration</h3>
                  <span className="text-sm text-amber-700">(Required)</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* OpenAI API Key */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      OpenAI API Key
                      <span className="text-red-500 ml-1">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showApiKeys.openai ? "text" : "password"}
                        value={state.config?.openaiApiKey || ''}
                        onChange={(e) => actions.setConfig({ openaiApiKey: e.target.value })}
                        placeholder="sk-..."
                        className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 hover:border-gray-400 hover:shadow-sm transition-all duration-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKeys(prev => ({ ...prev, openai: !prev.openai }))}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showApiKeys.openai ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    <div className="flex items-center mt-2">
                      <div className={`w-2 h-2 rounded-full mr-2 ${state.config?.openaiApiKey ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className="text-xs text-gray-500">
                        {state.config?.openaiApiKey ? 'Configured' : 'Required for video generation'}
                      </span>
                    </div>
                  </div>

                  {/* DeepSeek API Key */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      DeepSeek API Key
                      <span className="text-red-500 ml-1">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showApiKeys.deepseek ? "text" : "password"}
                        value={state.config?.deepseekApiKey || ''}
                        onChange={(e) => actions.setConfig({ deepseekApiKey: e.target.value })}
                        placeholder="sk-..."
                        className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 hover:border-gray-400 hover:shadow-sm transition-all duration-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKeys(prev => ({ ...prev, deepseek: !prev.deepseek }))}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showApiKeys.deepseek ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    <div className="flex items-center mt-2">
                      <div className={`w-2 h-2 rounded-full mr-2 ${state.config?.deepseekApiKey ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className="text-xs text-gray-500">
                        {state.config?.deepseekApiKey ? 'Configured' : 'Required for video generation'}
                      </span>
                    </div>
                  </div>

                  {/* ElevenLabs API Key */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ElevenLabs API Key
                      <span className="text-red-500 ml-1">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showApiKeys.elevenlabs ? "text" : "password"}
                        value={state.config?.elevenlabsApiKey || ''}
                        onChange={(e) => actions.setConfig({ elevenlabsApiKey: e.target.value })}
                        placeholder="sk_..."
                        className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 hover:border-gray-400 hover:shadow-sm transition-all duration-300"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKeys(prev => ({ ...prev, elevenlabs: !prev.elevenlabs }))}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showApiKeys.elevenlabs ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    <div className="flex items-center mt-2">
                      <div className={`w-2 h-2 rounded-full mr-2 ${state.config?.elevenlabsApiKey ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className="text-xs text-gray-500">
                        {state.config?.elevenlabsApiKey ? 'Configured' : 'Required for voice synthesis'}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-blue-800">
                    <strong>Secure:</strong> API keys are stored locally in your browser and used only for direct AI service communication.
                  </p>
                </div>
              </div>

              {/* Advanced Options Expandable Section */}
              {showAdvanced && (
                <div className="space-y-6 p-6   --bg-card: #e3e2e2 border border-gray-200 rounded-xl">
                  <div className="flex items-center space-x-2 mb-4">
                    <Settings className="h-5 w-5 text-gray-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Advanced Options</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Voice & Narration */}
                    <div className="space-y-4">
                      <h4 className="text-base font-semibold text-gray-800 flex items-center space-x-2">
                        <Mic className="h-4 w-4 text-blue-600" />
                        <span>Voice & Narration</span>
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <VoiceSelector 
                            selectedVoice={selectedVoice}
                            onVoiceChange={setSelectedVoice}
                            compact={true}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Speaking Speed</label>
                          <select 
                            value={voiceSpeed}
                            onChange={(e) => setVoiceSpeed(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                          >
                            <option>Normal</option>
                            <option>Slow</option>
                            <option>Fast</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Teaching Style</label>
                          <select 
                            value={teachingStyle}
                            onChange={(e) => setTeachingStyle(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                          >
                            <option>Academic</option>
                            <option>Professional</option>
                            <option>Story telling</option>
                            <option>Friendly</option>
                          </select>
                        </div>
                        <div>
                          <BackgroundMusicSelector 
                            selectedMusic={selectedMusic}
                            onMusicChange={setSelectedMusic}
                            compact={true}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Music Volume</label>
                          <select 
                            value={musicVolume}
                            onChange={(e) => setMusicVolume(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Visual Content */}
                    <div className="space-y-4">
                      <h4 className="text-base font-semibold text-gray-800 flex items-center space-x-2">
                        <Image className="h-4 w-4 text-blue-600" />
                        <span>Visual Content</span>
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Visual Style</label>
                          <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500">
                            <option>Modern</option>
                            <option>Minimalist</option>
                            <option>Colorful</option>
                            <option>Professional</option>
                            <option>Academic</option>
                            <option>Creative</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Font Style</label>
                          <select 
                            value={fontStyle}
                            onChange={(e) => setFontStyle(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 font-style-dropdown"
                            style={{fontFamily: getFontFamilyForStyle(fontStyle)}}
                          >
                            <option value="Sans-serif (Modern)" style={{fontFamily: 'system-ui, -apple-system, sans-serif'}}>Sans-serif (Modern)</option>
                            <option value="Serif (Traditional)" style={{fontFamily: 'Georgia, Times, serif'}}>Serif (Traditional)</option>
                            <option value="Roboto (Clean)" style={{fontFamily: 'Roboto, system-ui, sans-serif'}}>Roboto (Clean)</option>
                            <option value="Open Sans (Friendly)" style={{fontFamily: 'Open Sans, system-ui, sans-serif'}}>Open Sans (Friendly)</option>
                            <option value="Montserrat (Bold)" style={{fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: '600'}}>Montserrat (Bold)</option>
                            <option value="Lato (Professional)" style={{fontFamily: 'Lato, system-ui, sans-serif'}}>Lato (Professional)</option>
                            <option value="Poppins (Rounded)" style={{fontFamily: 'Poppins, system-ui, sans-serif'}}>Poppins (Rounded)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Text Size</label>
                          <select 
                            value={textSize}
                            onChange={(e) => setTextSize(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          >
                            <option value="Small">Small</option>
                            <option value="Medium">Medium</option>
                            <option value="Large">Large</option>
                            <option value="Extra Large">Extra Large</option>
                          </select>
                        </div>
                        <label className="flex items-center space-x-3">
                          <input type="checkbox" className="rounded border-gray-300 text-purple-600 focus:ring-purple-500" />
                          <span className="text-sm text-gray-700">Include animations</span>
                        </label>
                        <label className="flex items-center space-x-3">
                          <input type="checkbox" className="rounded border-gray-300 text-purple-600 focus:ring-purple-500" />
                          <span className="text-sm text-gray-700">Add transitions</span>
                        </label>
                      </div>
                    </div>

                    {/* Branding Options */}
                    <div className="space-y-4">
                      <h4 className="text-base font-semibold text-gray-800 flex items-center space-x-2">
                        <Palette className="h-4 w-4 text-blue-600" />
                        <span>Branding Options</span>
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Color Scheme</label>
                          <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500">
                            <option>Default</option>
                            <option>Blue & White</option>
                            <option>Green & Yellow</option>
                            <option>Purple & Teal</option>
                            <option>Red & Black</option>
                            <option>Orange & Blue</option>
                            <option>Custom</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Add Logo</label>
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-orange-400 transition-colors">
                            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-600 mb-2">Upload your logo</p>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              id="logo-upload"
                              onChange={handleLogoUpload}
                            />
                            {logoFile && (
                              <p className="text-xs text-green-600 mt-1">
                                ✓ {logoFile.name}
                              </p>
                            )}
                            <label
                              htmlFor="logo-upload"
                              className="inline-flex items-center px-3 py-1 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer"
                            >
                              Choose File
                            </label>
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Logo Position</label>
                          <select 
                            value={logoPosition}
                            onChange={(e) => setLogoPosition(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                          >
                            <option value="None">None</option>
                            <option value="Top Right">Top Right</option>
                            <option value="Top Left">Top Left</option>
                            <option value="Bottom Right">Bottom Right</option>
                            <option value="Bottom Left">Bottom Left</option>
                            <option value="Center Top">Center Top</option>
                            <option value="Center Bottom">Center Bottom</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Logo Size</label>
                          <select 
                            value={logoSize}
                            onChange={(e) => setLogoSize(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                          >
                            <option value="Small">Small</option>
                            <option value="Medium">Medium</option>
                            <option value="Large">Large</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Advanced Options Toggle */}
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="w-full flex items-center justify-center space-x-2 px-6 py-3 border-2 border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-all duration-200"
                >
                  <Settings className="h-4 w-4" />
                  <span>Advanced Options</span>
                  {showAdvanced ? (
                    <ChevronUp className="h-4 w-4 transition-transform duration-200" />
                  ) : (
                    <ChevronDown className="h-4 w-4 transition-transform duration-200" />
                  )}
                </button>
              </div>

              {/* Generate Button */}
              <div className="pt-6">
                <button
                  type="submit"
                  disabled={!topic.trim() || !state.config?.openaiApiKey || !state.config?.deepseekApiKey}
                  className="w-full flex items-center justify-center space-x-3 px-8 py-4 bg-gradient-to-r from-primary-800 to-secondary-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  <Sparkles className="h-5 w-5" />
                  <span>Generate Educational Video</span>
                </button>
                
                {(!state.config?.openaiApiKey || !state.config?.deepseekApiKey) && (
                  <p className="text-sm text-red-600 text-center mt-2">
                    Please configure your API keys above to generate videos
                  </p>
                )}
              </div>
            </form>
        </div>
      </div>
    </section>
  );
};

HeroSection.displayName = 'HeroSection';

export default HeroSection;