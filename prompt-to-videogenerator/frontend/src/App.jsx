import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import ConfigurationSections from './components/ConfigurationSections';
import GenerationControlPanel from './components/GenerationControlPanel';
import FeaturesShowcase from './components/FeaturesShowcase';
import Footer from './components/Footer';
import { VideoGeneratorProvider, useVideoGenerator } from './contexts/VideoGeneratorContext';
import { videoGeneratorAPI } from './services/api';

const AppContent = () => {
  const [currentResult, setCurrentResult] = useState(null);
  const [generationStep, setGenerationStep] = useState('ready'); // ready, generating, complete, error
  const { state } = useVideoGenerator();


  const handleVideoGeneration = async (videoConfig) => {
    setGenerationStep('generating');
    try {
      // Prepare the payload for the API
      const payload = {
        prompt: videoConfig.topic || '',
        additionalContext: videoConfig.additionalContext || '',
        config: {
          openaiApiKey: state.config?.openaiApiKey || '',
          deepseekApiKey: state.config?.deepseekApiKey || '',
          elevenlabsApiKey: state.config?.elevenlabsApiKey || '',
          geminiApiKey: state.config?.geminiApiKey || '',
          fontStyle: videoConfig.fontStyle || 'Sans-serif (Modern)',
          textSize: videoConfig.textSize || 'Medium'
        },
        preferences: {
          targetAudience: videoConfig.targetAudience || 'Beginners',
          complexityLevel: videoConfig.complexityLevel || 50,
          videoLength: videoConfig.videoLength || '5-7min',
          teachingStyle: videoConfig.teachingStyle || 'Professional',
          selectedVoice: videoConfig.selectedVoice || 'alice',
          voiceSpeed: videoConfig.voiceSpeed || 'Normal',
          includeExamples: videoConfig.includeExamples !== false,
          includeAnalogies: videoConfig.includeAnalogies !== false,
          includeMisconceptions: videoConfig.includeMisconceptions === true,
          selectedMusic: videoConfig.selectedMusic || 'none',
          musicVolume: videoConfig.musicVolume || 'Medium',
          logoPosition: videoConfig.logoPosition || 'None',
          logoSize: videoConfig.logoSize || 'Small'
        }
      };

      // Make the actual API call with logo file if provided
      const result = await videoGeneratorAPI.generateVideoWithLogo(payload, videoConfig.logoFile, (progress, message) => {
        console.log(`Progress: ${progress}% - ${message}`);
        // You can update UI with progress here if needed
      });

      setCurrentResult(result);
      setGenerationStep('complete');
    } catch (error) {
      console.error('Video generation failed:', error);
      setGenerationStep('error');
    }
  };

  return (
    <>
      {/* Enhanced Toast Notifications */}
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 5000,
          style: {
            background: '#1e293b',
            color: '#f8fafc',
            borderRadius: '12px',
            border: '1px solid #334155',
            fontSize: '14px',
            fontWeight: '500',
          },
          success: {
            style: {
              background: '#059669',
              border: '1px solid #16a34a',
            },
          },
          error: {
            style: {
              background: '#dc2626',
              border: '1px solid #ef4444',
            },
          },
        }}
      />

      {/* Modern Full-Width Layout (No Sidebar) */}
      <div className="platform-container">
        {/* Professional Header Navigation */}
        <Header />
        
        {/* Main Content - Vertical Flow */}
        <main className="relative">
          {/* Hero Section with Primary CTA */}
          <HeroSection onGenerate={handleVideoGeneration} />
          
          {/* Configuration Sections - Stacked Vertically */}
          <ConfigurationSections />
          
          {/* Generation Control Panel */}
          <GenerationControlPanel 
            generationStep={generationStep}
            currentResult={currentResult}
            onGenerate={handleVideoGeneration}
          />
          
          {/* Features Showcase & Tips */}
          <FeaturesShowcase />
        </main>

        {/* Professional Footer */}
        <Footer />
      </div>
    </>
  );
};

function App() {
  return (
    <VideoGeneratorProvider>
      <AppContent />
    </VideoGeneratorProvider>
  );
}

export default App;