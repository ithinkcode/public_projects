import React from 'react';
import { 
  Brain, 
  Palette, 
  Mic, 
  Video, 
  BookOpen, 
  FileText,
  Sparkles,
  Zap,
  Target,
  CheckCircle
} from 'lucide-react';

const FeaturesPanel = () => {
  const features = [
    {
      icon: Brain,
      title: "AI-Powered Script",
      description: "Creates pedagogically sound educational content using advanced language models",
      benefit: "Save 90% of content creation time",
      color: "from-primary-500 to-primary-600",
      bgColor: "bg-primary-50",
      iconColor: "text-primary-600",
      borderColor: "border-primary-200"
    },
    {
      icon: Palette,
      title: "Visual Generation",
      description: "DALL-E powered illustrations and educational visuals for each concept",
      benefit: "Professional visuals every time",
      color: "from-accent-purple to-purple-600",
      bgColor: "bg-purple-50",
      iconColor: "text-accent-purple",
      borderColor: "border-purple-200"
    },
    {
      icon: Mic,
      title: "Professional Voice",
      description: "Natural-sounding narration with teaching tone and emotional intelligence",
      benefit: "Human-like voice quality",
      color: "from-success-500 to-success-600",
      bgColor: "bg-success-50",
      iconColor: "text-success-600",
      borderColor: "border-success-200"
    },
    {
      icon: Video,
      title: "Auto Video Assembly",
      description: "Seamless integration of visuals, audio, and educational content",
      benefit: "HD quality output",
      color: "from-error-500 to-error-600",
      bgColor: "bg-error-50",
      iconColor: "text-error-600",
      borderColor: "border-error-200"
    },
    {
      icon: BookOpen,
      title: "Teaching Excellence",
      description: "Incorporates proven educational techniques and learning methodologies",
      benefit: "Research-backed approach",
      color: "from-accent-indigo to-indigo-600",
      bgColor: "bg-indigo-50",
      iconColor: "text-accent-indigo",
      borderColor: "border-indigo-200"
    },
    {
      icon: FileText,
      title: "Multi-step Breakdown",
      description: "Complex concepts broken into digestible, progressive learning parts",
      benefit: "Optimal learning flow",
      color: "from-warning-500 to-warning-600",
      bgColor: "bg-warning-50",
      iconColor: "text-warning-600",
      borderColor: "border-warning-200"
    }
  ];

  return (
    <div className="card card-elevated overflow-hidden animate-fade-in">
      {/* Enhanced Header with Gradient */}
      <div className="bg-gradient-to-br from-primary-50 via-background-secondary to-accent-indigo/5 p-6 border-b border-border-default">
        <div className="flex items-center space-x-4 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-card">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-heading-1 font-bold text-text-primary mb-1">
              Features
            </h2>
            <p className="text-body-small text-text-secondary">
              Powered by cutting-edge AI technology
            </p>
          </div>
        </div>
        
        {/* Key Benefits Row */}
        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-8 h-8 bg-success-100 rounded-lg mb-2">
              <Zap className="h-4 w-4 text-success-600" />
            </div>
            <div className="text-caption font-semibold text-success-800">5 MIN</div>
            <div className="text-caption text-text-muted">Creation Time</div>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-8 h-8 bg-primary-100 rounded-lg mb-2">
              <Target className="h-4 w-4 text-primary-600" />
            </div>
            <div className="text-caption font-semibold text-primary-800">95%</div>
            <div className="text-caption text-text-muted">Accuracy</div>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-8 h-8 bg-accent-purple/10 rounded-lg mb-2">
              <CheckCircle className="h-4 w-4 text-accent-purple" />
            </div>
            <div className="text-caption font-semibold text-purple-800">HD</div>
            <div className="text-caption text-text-muted">Quality</div>
          </div>
        </div>
      </div>

      {/* Enhanced Features Grid */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-stagger">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <div
                key={index}
                className={`card-feature-enhanced group p-4 rounded-xl border ${feature.borderColor} ${feature.bgColor} hover:shadow-card-hover transition-all duration-300 hover-lift`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start space-x-4">
                  {/* Enhanced Icon with Gradient Background */}
                  <div className={`relative w-12 h-12 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center shadow-card group-hover:scale-110 transition-transform duration-300`}>
                    <IconComponent className="h-6 w-6 text-white" />
                    <div className="absolute inset-0 bg-white/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    {/* Title with Enhanced Typography */}
                    <h3 className="text-body font-semibold text-text-primary group-hover:text-primary-700 transition-colors duration-200 mb-2">
                      {feature.title}
                    </h3>
                    
                    {/* Description */}
                    <p className="text-body-small text-text-secondary leading-relaxed mb-3">
                      {feature.description}
                    </p>
                    
                    {/* Benefit Badge */}
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-caption font-medium ${feature.bgColor} ${feature.iconColor} border ${feature.borderColor}`}>
                      <div className={`w-1.5 h-1.5 ${feature.iconColor.replace('text-', 'bg-')} rounded-full mr-2 animate-pulse`}></div>
                      {feature.benefit}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Enhanced Technology Stack */}
      <div className="px-6 pb-6">
        <div className="bg-gradient-to-r from-gray-50 to-background-secondary rounded-xl p-4 border border-border-default">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-br from-text-secondary to-text-primary rounded-lg flex items-center justify-center">
              <span className="text-white text-sm font-bold">⚡</span>
            </div>
            <div>
              <h3 className="text-body font-semibold text-text-primary">
                Powered By
              </h3>
              <p className="text-body-small text-text-secondary">
                Industry-leading AI technologies
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'DeepSeek LLM', desc: 'Content Generation', color: 'bg-primary-100 text-primary-800 border-primary-200' },
              { name: 'DALL-E 3', desc: 'Visual Creation', color: 'bg-success-100 text-success-800 border-success-200' },
              { name: 'Coqui TTS', desc: 'Voice Synthesis', color: 'bg-warning-100 text-warning-800 border-warning-200' },
              { name: 'FFmpeg', desc: 'Video Processing', color: 'bg-error-100 text-error-800 border-error-200' }
            ].map((tech, index) => (
              <div
                key={tech.name}
                className={`p-3 rounded-lg border ${tech.color} transition-all duration-200 hover:scale-105 hover:shadow-card group cursor-default`}
                style={{ animationDelay: `${(index + features.length) * 100}ms` }}
              >
                <div className="text-body-small font-semibold">{tech.name}</div>
                <div className="text-caption opacity-80">{tech.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Add prop types for better development experience
FeaturesPanel.displayName = 'FeaturesPanel';

export default FeaturesPanel;