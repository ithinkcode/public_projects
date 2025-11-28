import React from 'react';
import { 
  Calculator, 
  Dna, 
  Play, 
  GraduationCap, 
  BookOpen, 
  Atom, 
  Microscope, 
  Lightbulb, 
  Brain, 
  Globe 
} from 'lucide-react';

const Galaxy3DBackground = ({ variant = 'default', showIcons = false }) => {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Distant Galaxy */}
      <div className="absolute top-[10%] right-[5%] w-96 h-96 opacity-30" style={{
        background: 'radial-gradient(ellipse, rgba(147,51,234,0.2) 0%, rgba(79,70,229,0.15) 30%, rgba(14,116,144,0.1) 60%, transparent 80%)',
        borderRadius: '50%',
        filter: 'blur(40px)',
        animation: 'galaxyRotate 120s linear infinite'
      }}></div>
      
      {/* Nebula Clouds */}
      <div className="absolute top-[20%] left-[8%] w-80 h-80 opacity-25" style={{
        background: 'radial-gradient(ellipse, rgba(139,92,246,0.3) 0%, rgba(59,130,246,0.2) 40%, rgba(20,184,166,0.15) 70%, transparent 90%)',
        borderRadius: '60%',
        filter: 'blur(60px)',
        animation: 'nebulaFloat 80s ease-in-out infinite'
      }}></div>
      
      <div className="absolute bottom-[15%] right-[15%] w-64 h-64 opacity-20" style={{
        background: 'radial-gradient(ellipse, rgba(168,85,247,0.25) 0%, rgba(99,102,241,0.18) 50%, rgba(34,197,94,0.12) 80%, transparent 95%)',
        borderRadius: '70%',
        filter: 'blur(50px)',
        animation: 'nebulaFloat2 100s ease-in-out infinite',
        animationDelay: '20s'
      }}></div>
      
      {/* Twinkling Stars */}
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="absolute w-1 h-1 bg-white rounded-full opacity-70"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animation: `twinkle ${2 + Math.random() * 3}s ease-in-out infinite`,
            animationDelay: `${Math.random() * 5}s`
          }}
        ></div>
      ))}
      
      {/* Enhanced Cosmic Particles for visual depth */}
      {[...Array(30)].map((_, i) => (
        <div
          key={`particle-${i}`}
          className="absolute w-1 h-1 bg-gradient-to-r from-purple-400/30 to-blue-400/30 rounded-full"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animation: `particleDrift ${15 + Math.random() * 10}s linear infinite`,
            animationDelay: `${Math.random() * 10}s`
          }}
        ></div>
      ))}
    </div>
  );
};

Galaxy3DBackground.displayName = 'Galaxy3DBackground';

export default Galaxy3DBackground;