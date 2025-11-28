import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { useVideoGenerator } from '../contexts/VideoGeneratorContext';

const SystemStatus = () => {
  const { state, actions } = useVideoGenerator();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    actions.checkSystemStatus();
  }, []);

  const handleRefreshStatus = async () => {
    setChecking(true);
    try {
      await actions.checkSystemStatus();
    } finally {
      setChecking(false);
    }
  };

  const getStatusIcon = (status) => {
    if (status === true) return <CheckCircle className="h-5 w-5 text-green-500" />;
    if (status === false) return <XCircle className="h-5 w-5 text-red-500" />;
    return <AlertCircle className="h-5 w-5 text-yellow-500" />;
  };

  const getStatusText = (status) => {
    if (status === true) return 'Ready';
    if (status === false) return 'Missing';
    return 'Optional';
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">🔧 System Status</h2>
        <button
          onClick={handleRefreshStatus}
          disabled={checking}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          <RefreshCw className={`h-5 w-5 ${checking ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* API Keys Status */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">API Keys</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">DeepSeek</span>
              <div className="flex items-center space-x-2">
                {getStatusIcon(state.systemStatus.apiKeys.deepseek)}
                <span className="text-sm">{getStatusText(state.systemStatus.apiKeys.deepseek)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">OpenAI</span>
              <div className="flex items-center space-x-2">
                {getStatusIcon(state.systemStatus.apiKeys.openai)}
                <span className="text-sm">{getStatusText(state.systemStatus.apiKeys.openai)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dependencies Status */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Dependencies</h3>
          <div className="space-y-2">
            {Object.entries(state.systemStatus.dependencies || {}).map(([dep, status]) => (
              <div key={dep} className="flex items-center justify-between">
                <span className="text-sm text-gray-700 capitalize">{dep.replace('_', ' ')}</span>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(status)}
                  <span className="text-sm">{getStatusText(status)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Overall Status */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Overall Status</h3>
          <div className="text-center">
            {state.systemStatus.apiKeys.openai && state.systemStatus.apiKeys.deepseek ? (
              <div className="text-green-600">
                <CheckCircle className="h-12 w-12 mx-auto mb-2" />
                <p className="font-medium">System Ready</p>
                <p className="text-sm text-gray-600">All systems operational</p>
              </div>
            ) : (
              <div className="text-yellow-600">
                <AlertCircle className="h-12 w-12 mx-auto mb-2" />
                <p className="font-medium">Setup Required</p>
                <p className="text-sm text-gray-600">Configure API keys to start</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};


export default SystemStatus;