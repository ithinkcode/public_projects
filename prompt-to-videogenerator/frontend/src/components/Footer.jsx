import React from 'react';
import { Heart, Github, Twitter } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">🎬</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Educational Video Generator</span>
            </div>
            <p className="text-gray-600 mb-4">
              Transform knowledge into engaging educational experiences with AI-powered teaching excellence. 
              Powered by DeepSeek LLM, DALL-E, and ElevenLabs.
            </p>
            <div className="flex items-center text-gray-600">
              <span>Built with</span>
              <Heart className="h-4 w-4 text-red-500 mx-1" />
              <span>for educators and learners everywhere</span>
            </div>
          </div>

          {/* Technology */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Technology</h3>
            <ul className="space-y-2 text-gray-600">
              <li>React + Vite</li>
              <li>TailwindCSS</li>
              <li>FastAPI</li>
              <li>DeepSeek LLM</li>
              <li>DALL-E 3</li>
              <li>ElevenLabs</li>
            </ul>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Resources</h3>
            <ul className="space-y-2 text-gray-600">
              <li><a href="#" className="hover:text-primary-600 transition-colors">Documentation</a></li>
              <li><a href="#" className="hover:text-primary-600 transition-colors">API Reference</a></li>
              <li><a href="#" className="hover:text-primary-600 transition-colors">Examples</a></li>
              <li><a href="#" className="hover:text-primary-600 transition-colors">Support</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center">
          <p className="text-gray-600 text-sm">
            © 2025 Educational Video Generator. Open source project.
          </p>
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">
              <Github className="h-5 w-5" />
            </a>
            <a href="#" className="text-gray-400 hover:text-gray-600 transition-colors">
              <Twitter className="h-5 w-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;