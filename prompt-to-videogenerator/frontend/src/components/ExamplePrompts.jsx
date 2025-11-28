import React, { useState, useEffect } from 'react';
import { Copy, ArrowRight } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { videoGeneratorAPI } from '../services/api';

const ExamplePrompts = () => {
  const [examples, setExamples] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExamplePrompts();
  }, []);

  const loadExamplePrompts = async () => {
    try {
      const prompts = await videoGeneratorAPI.getExamplePrompts();
      setExamples(prompts);
    } catch (error) {
      console.error('Failed to load example prompts:', error);
      // Fallback data
      setExamples([
        {
          title: "Technical Programming Concept",
          prompt: "What is Python programming and why is it popular for beginners?",
          description: "Perfect for explaining programming concepts with practical examples"
        },
        {
          title: "Science Concept", 
          prompt: "Explain HTML in simple terms with real-world examples",
          description: "Great for making complex scientific topics accessible"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (prompt) => {
    navigator.clipboard.writeText(prompt);
    toast.success('Prompt copied to clipboard!');
  };

  const usePrompt = (prompt) => {
    toast.success('Prompt loaded! Scroll up to generate.');
  };

  if (loading) {
    return (
      <div className="mb-12">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mx-auto mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-gray-100 rounded-lg p-6 h-32"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-12">
      <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">
        💭 Example Educational Prompts
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {examples.map((example, index) => (
          <div key={index} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900">{example.title}</h3>
              <Copy 
                className="h-5 w-5 text-gray-400 hover:text-gray-600 cursor-pointer"
                onClick={() => copyToClipboard(example.prompt)}
              />
            </div>
            
            <p className="text-gray-700 mb-3 italic">"{example.prompt}"</p>
            <p className="text-sm text-gray-600 mb-4">{example.description}</p>
            
            <button
              onClick={() => usePrompt(example.prompt)}
              className="flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-medium transition-colors"
            >
              <span>Use This Prompt</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ExamplePrompts;