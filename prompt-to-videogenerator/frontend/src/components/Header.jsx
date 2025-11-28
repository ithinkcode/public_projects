import React, { useState, useEffect } from 'react';
import { Menu, Settings, Play, Sparkles, User, BookOpen, FolderOpen, Layout, CheckCircle2 } from 'lucide-react';

const Header = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header className="bg-blue/95 transition-all duration-300 hover:bg-blue hover:shadow-lg">
      <div className="max-w-10xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-12 group">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-5">
            <div className="flex items-center space-x-3 group">
              <div className="relative w-12 h-12 bg-gradient-to-br from-primary-800 via-secondary-700 to-accent-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                <Play className="h-7 w-7 text-white group-hover:scale-110 transition-transform duration-300" />
                <div className="absolute inset-0 bg-white/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              <div>
                <h1 className="text-2xl font-bold block bg-gradient-to-r from-purple-300 via-blue-300 to-teal-300 bg-clip-text text-transparent bg-clip-text text-transparent group-hover:from-primary-700 group-hover:to-secondary-600 transition-all duration-300">
                  EduVideo Pro 
                </h1>
                <p className="text-sm text-gray-400 group-hover:text-gray-600 transition-colors duration-300">
                  AI-Powered Educational Content
                </p>
              </div>
            </div>
          </div>

          {/* Main Navigation */}
          <nav className="hidden md:flex items-center space-x-12">
            <a 
              href="#create" 
              className="flex items-center space-x-2 px-4 py-2 rounded-lg text-gray-400 hover:text-primary-800 hover:bg-gray-50 transition-all duration-200 group"
            >
              <Play className="h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
              <span className="font-medium">Create</span>
            </a>
            <a 
              href="#library" 
              className="flex items-center space-x-2 px-4 py-2 rounded-lg text-gray-400 hover:text-primary-800 hover:bg-gray-50 transition-all duration-200 group"
            >
              <FolderOpen className="h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
              <span className="font-medium">Library</span>
            </a>
            <a 
              href="#templates" 
              className="flex items-center space-x-2 px-4 py-2 rounded-lg text-gray-400 hover:text-primary-800 hover:bg-gray-50 transition-all duration-200 group"
            >
              <Layout className="h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
              <span className="font-medium">Templates</span>
            </a>
          </nav>

          {/* Status & User Menu */}
          <div className="flex items-center space-x-4">
            {/* AI Status Indicator */}

            {/* <div className="hidden sm:flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-success-50 to-success-100 rounded-xl border border-success-200 hover:shadow-md transition-all duration-300 hover:scale-105 group cursor-default">
              <div className="relative">
                <CheckCircle2 className="h-4 w-4 text-success-700" />
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-success-500 rounded-full animate-pulse"></div>
              </div>
              <span className="text-sm font-semibold text-success-800">
                AI Ready
              </span>
            </div> */}

            {/* User Account */}
            <div className="relative group">
              <button className="flex items-center space-x-2 p-2 rounded-xl hover:bg-gray-50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-lg flex items-center justify-center shadow-md">
                  <User className="h-4 w-4 text-white" />
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-sm font-medium text-gray-400">Account</div>
                </div>
              </button>

              {/* User Dropdown (placeholder) */}
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                <div className="p-2">
                  <a href="#profile" className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                    <User className="h-4 w-4" />
                    <span>Profile</span>
                  </a>
                  <a href="#settings" className="flex items-center space-x-2 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button className="md:hidden p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500">
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Subtle brand accent line */}
      <div className="h-1 bg-gradient-to-r from-primary-800 via-secondary-700 to-accent-600 opacity-20"></div>
    </header>
  );
};

// Add display name for debugging
Header.displayName = 'Header';

export default Header;