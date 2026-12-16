/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta azul escuro da Fabricação de Alumínio
        navy: {
          950: '#060E1F',
          900: '#0A1A33',
          800: '#0F2547',
          700: '#16335E',
          600: '#1E4380'
        },
        accent: '#3B82F6'
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif']
      },
      boxShadow: {
        soft: '0 1px 2px rgba(2, 8, 23, 0.25), 0 4px 16px -4px rgba(2, 8, 23, 0.35)',
        lift: '0 2px 4px rgba(2, 8, 23, 0.3), 0 14px 30px -8px rgba(2, 8, 23, 0.55)',
        glow: '0 0 0 1px rgba(59, 130, 246, 0.35), 0 8px 24px -6px rgba(59, 130, 246, 0.45)'
      }
    }
  },
  plugins: []
};
