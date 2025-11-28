import React from 'react';
import { AlertTriangle, CheckCircle, Info, X, ArrowRight } from 'lucide-react';

const AlertBanner = ({ 
  type = 'warning', 
  title, 
  message, 
  action, 
  onAction, 
  onDismiss, 
  dismissible = true,
  className = '' 
}) => {
  const getTypeStyles = () => {
    switch (type) {
      case 'error':
        return {
          container: 'bg-error-50 border-error-200 text-error-800',
          icon: 'text-error-600',
          button: 'bg-error-600 hover:bg-error-700 text-white',
          dismissButton: 'text-error-600 hover:text-error-800 hover:bg-error-100'
        };
      case 'success':
        return {
          container: 'bg-success-50 border-success-200 text-success-800',
          icon: 'text-success-600',
          button: 'bg-success-600 hover:bg-success-700 text-white',
          dismissButton: 'text-success-600 hover:text-success-800 hover:bg-success-100'
        };
      case 'info':
        return {
          container: 'bg-info-50 border-info-200 text-info-800',
          icon: 'text-info-600',
          button: 'bg-info-600 hover:bg-info-700 text-white',
          dismissButton: 'text-info-600 hover:text-info-800 hover:bg-info-100'
        };
      case 'warning':
      default:
        return {
          container: 'bg-warning-50 border-warning-200 text-warning-800',
          icon: 'text-warning-600',
          button: 'bg-warning-600 hover:bg-warning-700 text-white',
          dismissButton: 'text-warning-600 hover:text-warning-800 hover:bg-warning-100'
        };
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'error':
        return <AlertTriangle className="h-5 w-5" />;
      case 'success':
        return <CheckCircle className="h-5 w-5" />;
      case 'info':
        return <Info className="h-5 w-5" />;
      case 'warning':
      default:
        return <AlertTriangle className="h-5 w-5" />;
    }
  };

  const styles = getTypeStyles();

  return (
    <div 
      className={`border rounded-lg p-4 shadow-sm transition-all duration-300 hover:shadow-md ${styles.container} ${className}`}
      role="alert"
      aria-live={type === 'error' ? 'assertive' : 'polite'}
    >
      <div className="flex items-start space-x-3">
        {/* Icon */}
        <div className={`flex-shrink-0 ${styles.icon}`} aria-hidden="true">
          {getIcon()}
        </div>

        {/* Content */}
        <div className="flex-grow min-w-0">
          {title && (
            <h3 className="text-body font-semibold mb-1">
              {title}
            </h3>
          )}
          {message && (
            <p className="text-body leading-relaxed">
              {message}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          {action && onAction && (
            <button
              onClick={onAction}
              className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-caption font-medium transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current ${styles.button}`}
              aria-label={`${action} - ${title || message}`}
            >
              <span>{action}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}

          {dismissible && onDismiss && (
            <button
              onClick={onDismiss}
              className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current ${styles.dismissButton}`}
              aria-label="Dismiss alert"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Predefined alert configurations
export const ConfigurationAlert = ({ isVisible, onConfigure, onDismiss }) => {
  if (!isVisible) return null;

  return (
    <AlertBanner
      type="warning"
      title="Action Required: Configure API Keys"
      message="Configure your API keys to enable video generation. This takes less than 2 minutes."
      action="Complete Setup"
      onAction={onConfigure}
      onDismiss={onDismiss}
      className="mb-6"
    />
  );
};

export const SuccessAlert = ({ isVisible, title, message, onDismiss }) => {
  if (!isVisible) return null;

  return (
    <AlertBanner
      type="success"
      title={title}
      message={message}
      onDismiss={onDismiss}
      className="mb-6"
    />
  );
};

export const ErrorAlert = ({ isVisible, title, message, action, onAction, onDismiss }) => {
  if (!isVisible) return null;

  return (
    <AlertBanner
      type="error"
      title={title}
      message={message}
      action={action}
      onAction={onAction}
      onDismiss={onDismiss}
      className="mb-6"
    />
  );
};

// Display name for debugging
AlertBanner.displayName = 'AlertBanner';
ConfigurationAlert.displayName = 'ConfigurationAlert';
SuccessAlert.displayName = 'SuccessAlert';
ErrorAlert.displayName = 'ErrorAlert';

export default AlertBanner;