import React from 'react';
import { Target, BookOpen, Video } from 'lucide-react';

const TipsSection = () => {
  const tipCategories = [
    {
      icon: Target,
      title: "Effective Prompts",
      color: "bg-blue-50 border-blue-200",
      iconColor: "text-blue-600",
      tips: [
        "Be specific about the concept",
        "Mention target audience level", 
        "Include context or use cases",
        "Specify if you want analogies"
      ]
    },
    {
      icon: BookOpen,
      title: "Educational Best Practices",
      color: "bg-green-50 border-green-200", 
      iconColor: "text-green-600",
      tips: [
        "Start with fundamentals",
        "Use real-world examples",
        "Address common misconceptions", 
        "Build complexity gradually"
      ]
    },
    {
      icon: Video,
      title: "Video Quality Tips",
      color: "bg-purple-50 border-purple-200",
      iconColor: "text-purple-600", 
      tips: [
        "Choose appropriate audience level",
        "Select voice style that fits topic",
        "Include visual descriptions",
        "Keep concepts focused"
      ]
    }
  ];

  return (
    <div className="mb-12">
      <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">
        💡 Tips for Better Educational Videos
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {tipCategories.map((category, index) => {
          const IconComponent = category.icon;
          return (
            <div key={index} className={`border-2 rounded-xl p-6 ${category.color}`}>
              <div className="flex items-center mb-4">
                <IconComponent className={`h-6 w-6 ${category.iconColor} mr-3`} />
                <h3 className="text-lg font-semibold text-gray-900">{category.title}</h3>
              </div>
              <ul className="space-y-2">
                {category.tips.map((tip, tipIndex) => (
                  <li key={tipIndex} className="flex items-start text-gray-700">
                    <span className="text-primary-600 mr-2">•</span>
                    <span className="text-sm">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TipsSection;