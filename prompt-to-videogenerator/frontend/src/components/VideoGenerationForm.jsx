// REDESIGNED VideoGenerationForm.jsx - Modern Card-based Design
import React, { useState } from 'react';
import { Play, Loader2, AlertCircle, Sparkles, Zap, CheckCircle, ArrowRight, Target, Users, BookOpen, Lightbulb } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useVideoGenerator } from '../contexts/VideoGeneratorContext';

const VideoGenerationForm = ({ onResult }) => {
  const { state, actions } = useVideoGenerator();
  const [userPrompt, setUserPrompt] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [targetAudience, setTargetAudience] = useState('General');
  const [teachingStyle, setTeachingStyle] = useState('Conversational');
  const [includeExamples, setIncludeExamples] = useState(true);
  const [includeAnalogies, setIncludeAnalogies] = useState(true);

  const isFormValid = () => {
    return (
      userPrompt.trim() &&
      state.config?.openaiApiKey &&
      state.config?.deepseekApiKey &&
      !state.isGenerating
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isFormValid()) {
      if (!state.config?.openaiApiKey || !state.config?.deepseekApiKey) {
        toast.error('Please configure your API keys in the sidebar to get started.');
        return;
      }
      if (!userPrompt.trim()) {
        toast.error('Please enter a topic or question for your educational video.');
        return;
      }
      return;
    }

    try {
      const enhancedPrompt = {
        topic: userPrompt,
        additionalContext,
        targetAudience,
        teachingStyle,
        includeExamples,
        includeAnalogies
      };

      const result = await actions.generateVideo(enhancedPrompt);
      onResult(result);
      toast.success('🎉 Your educational video has been generated successfully!');
      
      // Clear form after successful generation
      setUserPrompt('');
      setAdditionalContext('');
    } catch (error) {
      console.error('Generation failed:', error);
      toast.error(`Generation failed: ${error.message}`);
    }
  };

  const examplePrompts = [
    {
      title: "Technical Concept",
      prompt: "What is machine learning and how does it work?",
      category: "AI/Tech"
    },
    {
      title: "Science Explanation",
      prompt: "How does photosynthesis work in plants?",
      category: "Science"
    },
    {
      title: "Programming Basics",
      prompt: "What is Python programming and why is it popular?",
      category: "Programming"
    },
    {
      title: "Business Concept",
      prompt: "What is blockchain technology and its applications?",
      category: "Business"
    }
  ];

  return (
    <div className="card card-elevated overflow-hidden animate-fade-in">
      {/* Redesigned Header with Visual Hierarchy */}
      <div className="bg-gradient-to-r from-primary-600 via-accent-purple to-primary-600 p-6 lg:p-8">
        <div className="flex items-center space-x-4 mb-4">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm ring-2 ring-white/20">
            <Play className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-heading-1 font-bold text-white mb-1">
              Create Educational Video
            </h2>
            <p className="text-caption text-primary-100 uppercase tracking-wide">
              AI-Powered Content Generation
            </p>
          </div>
        </div>
        <p className="text-body text-primary-100 max-w-2xl">
          Transform any topic into an engaging educational video with professional narration, visual slides, and comprehensive explanations.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 lg:p-8 space-y-8">
        {/* Main Input Section - Enhanced */}
        <div className="space-y-4">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <label htmlFor="user-prompt" className="block text-heading-2 font-semibold text-text-primary">
                What would you like to teach?
                <span className="text-error-500 ml-1">*</span>
              </label>
              <p className="text-body-small text-text-secondary mt-1">
                Describe the concept, topic, or question you want to explain
              </p>
            </div>
          </div>
          
          <div className="relative">
            <textarea
              id="user-prompt"
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Enter your topic or question here...&#10;&#10;Examples:&#10;• What is machine learning and how does it work?&#10;• Explain HTML in plants&#10;• How do neural networks learn?"
              rows={5}
              maxLength={500}
              className="input-field input-field-large focus:shadow-focus"
              disabled={state.isGenerating}
            />
            <div className="absolute bottom-4 right-4 text-caption text-text-muted bg-background-secondary px-2 py-1 rounded">
              {userPrompt.length}/50
            </div>
          </div>
          
          <div className="bg-primary-50 border border-primary-200 rounded-lg p-3">
            <p className="text-body-small text-primary-800 flex items-start gap-2">
              <Zap className="h-4 w-4 text-primary-600 mt-0.5 flex-shrink-0" />
              <span>
                <strong>Pro tip:</strong> Be specific and detailed. Include the target audience level and any particular aspects you want emphasized for better AI-generated content.
              </span>
            </p>
          </div>
        </div>

        {/* Quick Example Chips - Redesigned */}
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 bg-accent-emerald/10 rounded-md flex items-center justify-center">
              <Lightbulb className="h-4 w-4 text-accent-emerald" />
            </div>
            <h3 className="text-body font-semibold text-text-primary">
              Quick Start Examples
            </h3>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {examplePrompts.map((example, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setUserPrompt(example.prompt)}
                className="card-feature text-left p-4 hover:shadow-card-hover transition-all duration-200 group border border-border-default hover:border-primary-300 animate-scale-in"
                style={{ animationDelay: `${index * 100}ms` }}
                disabled={state.isGenerating}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="inline-block w-2 h-2 bg-primary-500 rounded-full"></span>
                      <div className="text-caption font-medium text-primary-600 uppercase tracking-wide">
                        {example.category}
                      </div>
                    </div>
                    <div className="text-body-small font-medium text-text-primary group-hover:text-primary-700 leading-relaxed">
                      {example.prompt}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-text-muted group-hover:text-primary-600 group-hover:translate-x-1 transition-all duration-200 flex-shrink-0 ml-3 mt-1" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Additional Context - Collapsible Section */}
        <div className="space-y-4">
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200">
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 bg-gray-200 rounded-md flex items-center justify-center group-open:bg-primary-100 transition-colors">
                  <BookOpen className="h-4 w-4 text-gray-600 group-open:text-primary-600" />
                </div>
                <div>
                  <h3 className="text-body font-medium text-text-primary">
                    Additional Context
                  </h3>
                  <p className="text-body-small text-text-secondary">
                    Optional details to customize your video
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-text-muted group-open:rotate-90 transition-transform duration-200" />
            </summary>
            
            <div className="mt-4 space-y-4">
              <div className="relative">
                <textarea
                  id="additional-context"
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  placeholder="Provide any specific aspects you want to emphasize, target audience details, particular examples to include, or teaching approach preferences..."
                  rows={4}
                  maxLength={300}
                  className="input-field focus:shadow-focus"
                  disabled={state.isGenerating}
                />
                <div className="absolute bottom-3 right-3 text-caption text-text-muted bg-background-secondary px-2 py-1 rounded">
                  {additionalContext.length}/300
                </div>
              </div>
            </div>
          </details>
        </div>

        {/* Advanced Settings - Enhanced Design */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-xl p-6 space-y-6 border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <Target className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-heading-2 font-semibold text-text-primary">
                Learning Preferences
              </h3>
              <p className="text-body-small text-text-secondary">
                Customize the teaching approach and style
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Target Audience - Enhanced */}
            <div className="space-y-3">
              <label className="block text-body font-medium text-text-primary flex items-center gap-2">
                <div className="w-5 h-5 bg-accent-emerald/10 rounded flex items-center justify-center">
                  <Users className="h-3 w-3 text-accent-emerald" />
                </div>
                Target Audience
              </label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="select-field focus:shadow-focus"
                disabled={state.isGenerating}
              >
                <option value="Beginners">👶 Complete Beginners</option>
                <option value="General">👥 General Public</option>
                <option value="Students">🎓 Students</option>
                <option value="Professionals">💼 Professionals</option>
                <option value="Advanced">🚀 Advanced Learners</option>
              </select>
            </div>

            {/* Teaching Style - Enhanced */}
            <div className="space-y-3 ">
              <label className="block text-body font-medium text-text-primary flex items-center gap-2">
                <div className="w-5 h-5 bg-accent-cyan/10 rounded flex items-center justify-center">
                  <BookOpen className="h-3 w-3 text-accent-cyan" />
                </div>
                Teaching Style
              </label>
              <select
                value={teachingStyle}
                onChange={(e) => setTeachingStyle(e.target.value)}
                className="select-field focus:shadow-focus"
                disabled={state.isGenerating}
              >
                <option value="Conversational">💬 Conversational</option>
                <option value="Academic">🎯 Academic</option>
                <option value="Enthusiastic">⚡ Enthusiastic</option>
                <option value="Step-by-step">📝 Step-by-step</option>
                <option value="Storytelling">📚 Storytelling</option>
              </select>
            </div>
          </div>


          {/* Enhancement Options - Redesigned */}
          <div className="space-y-4">
            <label className="block text-body font-medium text-text-primary flex items-center gap-2">
              <div className="w-5 h-5 bg-warning-100 rounded flex items-center justify-center">
                <Lightbulb className="h-3 w-3 text-warning-600" />
              </div>
              Enhancement Options
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-white/50 transition-colors duration-200 group">
                <input
                  type="checkbox"
                  checked={includeExamples}
                  onChange={(e) => setIncludeExamples(e.target.checked)}
                  className="checkbox-field"
                  disabled={state.isGenerating}
                />
                <div>
                  <span className="text-body-small font-medium text-text-primary group-hover:text-primary-700">Real-world Examples</span>
                  <p className="text-caption text-text-muted">Include practical applications</p>
                </div>
              </label>
              
              <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-white/50 transition-colors duration-200 group">
                <input
                  type="checkbox"
                  checked={includeAnalogies}
                  onChange={(e) => setIncludeAnalogies(e.target.checked)}
                  className="checkbox-field"
                  disabled={state.isGenerating}
                />
                <div>
                  <span className="text-body-small font-medium text-text-primary group-hover:text-primary-700">Analogies & Metaphors</span>
                  <p className="text-caption text-text-muted">Make complex ideas relatable</p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* API Key Status - Enhanced */}
        {(!state.config?.openaiApiKey || !state.config?.deepseekApiKey) && (
          <div className="bg-warning-50 border border-warning-200 rounded-xl p-4 animate-slide-in-left">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-warning-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-warning-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-body font-semibold text-warning-800 mb-1">Configuration Required</h3>
                <p className="text-body-small text-warning-700 leading-relaxed">
                  Please configure your OpenAI and DeepSeek API keys in the sidebar to start generating educational videos.
                </p>
                <button className="mt-3 btn btn-warning text-body-small px-4 py-2">
                  Open Configuration →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Generation Status - Enhanced */}
        {state.isGenerating && (
          <div className="bg-primary-50 border border-primary-200 rounded-xl p-6 animate-slide-in-right">
            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Loader2 className="h-6 w-6 text-primary-600 animate-spin" />
              </div>
              <div className="flex-1">
                <h3 className="text-heading-2 font-semibold text-primary-800 mb-2">Creating Your Video</h3>
                <p className="text-body text-primary-700 mb-4">
                  {state.generationStep || 'AI is analyzing your topic and creating engaging educational content...'}
                </p>
                
                {/* Progress visualization */}
                <div className="progress-bar mb-3">
                  <div className="progress-fill" style={{width: '45%'}}></div>
                </div>
                
                <div className="flex items-center justify-between text-body-small text-primary-600">
                  <span>Estimated time: 2-3 minutes</span>
                  <span className="animate-pulse">●●●</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submit Button - Enhanced */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={!isFormValid()}
            className={isFormValid() ? 'btn btn-primary btn-large w-full' : 'btn btn-disabled w-full'}
          >
            {state.isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Creating Your Video...</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5" />
                <span>Generate Educational Video</span>
                <CheckCircle className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </>
            )}
          </button>
        </div>

        {/* Help Text - Enhanced */}
        <div className="text-center bg-gray-50 rounded-lg p-4">
          <p className="text-body-small text-text-secondary leading-relaxed">
            🎬 Video generation typically takes <strong>2-3 minutes</strong>. Our AI will create professional slides, human-like narration, and engaging visuals tailored to your topic.
          </p>
          <div className="flex items-center justify-center space-x-6 mt-3 text-caption text-text-muted">
            <span>📝 Content Analysis</span>
            <span>🎨 Visual Creation</span>
            <span>🎙️ Voice Synthesis</span>
            <span>🎞️ Video Assembly</span>
          </div>
        </div>
      </form>
    </div>
  );
};

export default VideoGenerationForm;