/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'var(--color-border)',
        input: 'var(--color-input)',
        ring: 'var(--color-ring)',
        background: 'var(--color-background)', /* gray-50 / slate-950 */
        foreground: 'var(--color-foreground)', /* slate-900 / gray-200 */
        primary: {
          DEFAULT: 'var(--color-primary)', /* slate-700 / blue-600 */
          foreground: 'var(--color-primary-foreground)', /* white */
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)', /* brown-700 / sienna */
          foreground: 'var(--color-secondary-foreground)', /* white */
        },
        accent: {
          DEFAULT: 'var(--color-accent)', /* amber-600 / amber-500 */
          foreground: 'var(--color-accent-foreground)', /* white / slate-950 */
        },
        destructive: {
          DEFAULT: 'var(--color-destructive)', /* red-700 / red-500 */
          foreground: 'var(--color-destructive-foreground)', /* white */
        },
        success: {
          DEFAULT: 'var(--color-success)', /* green-700 / green-500 */
          foreground: 'var(--color-success-foreground)', /* white / slate-950 */
        },
        warning: {
          DEFAULT: 'var(--color-warning)', /* orange-700 / amber-500 */
          foreground: 'var(--color-warning-foreground)', /* white / slate-950 */
        },
        error: {
          DEFAULT: 'var(--color-error)', /* red-700 / red-500 */
          foreground: 'var(--color-error-foreground)', /* white */
        },
        muted: {
          DEFAULT: 'var(--color-muted)', /* slate-100 / slate-700 */
          foreground: 'var(--color-muted-foreground)', /* slate-500 / slate-400 */
        },
        card: {
          DEFAULT: 'var(--color-card)', /* white / slate-900 */
          foreground: 'var(--color-card-foreground)', /* slate-900 / gray-200 */
        },
        popover: {
          DEFAULT: 'var(--color-popover)', /* white / slate-900 */
          foreground: 'var(--color-popover-foreground)', /* slate-900 / gray-200 */
        },
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      fontFamily: {
        heading: ['Manrope', 'sans-serif'],
        body: ['Source Sans 3', 'sans-serif'],
        caption: ['Inter', 'sans-serif'],
        data: ['JetBrains Mono', 'monospace'],
      },
      spacing: {
        '6': '6px',
        '12': '12px',
        '18': '18px',
        '24': '24px',
        '32': '32px',
        '48': '48px',
        '64': '64px',
        '80': '80px',
        '112': '112px',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
        '2xl': 'var(--shadow-2xl)',
      },
      transitionDuration: {
        '250': '250ms',
      },
      transitionTimingFunction: {
        'ease-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'spring': 'cubic-bezier(0.34, 1.26, 0.64, 1)',
      },
      zIndex: {
        '1000': '1000',
        '1010': '1010',
        '1020': '1020',
        '1100': '1100',
        '1200': '1200',
        '1300': '1300',
        '1400': '1400',
        '1500': '1500',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
    require('tailwindcss-animate'),
  ],
}