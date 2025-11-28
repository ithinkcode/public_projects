/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Professional Brand Primary - Deep Blue
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af', // Professional Deep Blue
          900: '#1e3a8a',
          950: '#1e293b',
        },
        // Professional Brand Secondary - Sophisticated Purple
        secondary: {
          50: '#faf5ff',
          100: '#f3e8ff',
          200: '#e9d5ff',
          300: '#d8b4fe',
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7c3aed', // Sophisticated Purple
          800: '#6b21a8',
          900: '#581c87',
          950: '#3b0764',
        },
        // Complementary Accent - Teal
        accent: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0891b2', // Complementary Teal
          700: '#0e7490',
          800: '#155e75',
          900: '#164e63',
        },
        // Modern Success - Green
        success: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#059669', // Modern Green
          800: '#166534',
          900: '#14532d',
        },
        // Info - Blue
        info: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3B82F6', // Info - Blue-500
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        // Warm Warning - Amber
        warning: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706', // Warm Amber
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        // Refined Error - Red
        error: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626', // Refined Red
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
        },
        // Clean Neutral Palette
        gray: {
          50: '#f8fafc',  // Clean background
          100: '#f1f5f9', // Subtle surfaces
          200: '#e2e8f0', // Soft borders
          300: '#cbd5e1', // Medium borders
          400: '#94a3b8', // Muted text
          500: '#64748b', // Secondary text
          600: '#475569', // Dark secondary
          700: '#334155', // Dark text
          800: '#1e293b', // Very dark
          900: '#0f172a', // Almost black
        },
        // Semantic color mappings
        background: {
          primary: '#f8fafc',   // Clean background
          secondary: '#ffffff', // Pure white
          tertiary: '#f1f5f9',  // Subtle surfaces
          gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Hero gradient
        },
        text: {
          primary: '#0f172a',   // Almost black
          secondary: '#64748b', // Secondary text
          muted: '#94a3b8',     // Muted text
          inverse: '#ffffff',   // White text
        },
        border: {
          default: '#e2e8f0',   // Soft borders
          hover: '#cbd5e1',     // Medium borders
          focus: '#1e40af',     // Primary focus
        },
        // Brand Identity Colors
        brand: {
          blue: '#1e40af',    // Professional Deep Blue
          purple: '#7c3aed',  // Sophisticated Purple
          teal: '#0891b2',    // Complementary Teal
          orange: '#ea580c',  // Alternative accent
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      fontSize: {
        // Typography Scale - Updated to new specifications
        'display': ['32px', { lineHeight: '40px', fontWeight: '700' }],     // Display
        'heading-1': ['28px', { lineHeight: '36px', fontWeight: '600' }],    // Heading 1
        'heading-2': ['24px', { lineHeight: '32px', fontWeight: '600' }],    // Heading 2  
        'heading-3': ['20px', { lineHeight: '28px', fontWeight: '600' }],    // Heading 3
        'body-large': ['16px', { lineHeight: '24px', fontWeight: '400' }],   // Body Large
        'body': ['14px', { lineHeight: '20px', fontWeight: '400' }],         // Body
        'caption': ['12px', { lineHeight: '16px', fontWeight: '400' }],      // Caption
        // Legacy sizes for backward compatibility
        'body-small': ['14px', { lineHeight: '20px', fontWeight: '400' }],
      },
      spacing: {
        // 8px grid system
        'xs': '4px',      // 0.5 * 8px
        'sm': '8px',      // 1 * 8px
        'md': '16px',     // 2 * 8px
        'lg': '24px',     // 3 * 8px
        'xl': '32px',     // 4 * 8px
        '2xl': '48px',    // 6 * 8px
        '3xl': '64px',    // 8 * 8px
        // Legacy spacing for backward compatibility
        '18': '4.5rem',
        '72': '18rem',
        '80': '20rem',    // Sidebar width
        '84': '21rem',
        '88': '22rem',
        '92': '23rem',
        '96': '24rem',
        '320': '20rem',   // Custom sidebar width
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-gentle': 'bounceGentle 2s infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'hover-lift': 'hoverLift 0.2s ease-out',
        'button-press': 'buttonPress 0.1s ease-out',
        'card-hover': 'cardHover 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        bounceGentle: {
          '0%, 100%': { 
            transform: 'translateY(-5%)',
            animationTimingFunction: 'cubic-bezier(0.8, 0, 1, 1)',
          },
          '50%': { 
            transform: 'translateY(0)',
            animationTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
          },
        },
        hoverLift: {
          '0%': { transform: 'translateY(0) scale(1)' },
          '100%': { transform: 'translateY(-2px) scale(1.02)' },
        },
        buttonPress: {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(0.98)' },
          '100%': { transform: 'scale(1)' },
        },
        cardHover: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-4px)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        'card-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'card-elevated': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'focus': '0 0 0 3px rgba(59, 130, 246, 0.1)',
        'hero': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        'button': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'button-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      },
      gridTemplateColumns: {
        'sidebar': '20rem 1fr',
        'main': 'repeat(auto-fit, minmax(300px, 1fr))',
      },
      zIndex: {
        '60': '60',
        '70': '70',
        '80': '80',
        '90': '90',
        '100': '100',
      }
    },
  },
  plugins: [],
}