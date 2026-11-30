/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F3F1EA',
        sidebar: '#24251F',
        panel: '#FFFFFF',
        surface: '#F7F6F1',
        elevated: '#303129',
        line: '#E3E0D7',
        'line-strong': '#D2CEC2',
        accent: '#9D633D',
        'accent-hover': '#84512F',
        'accent-soft': '#F1E7DD',
        ink: '#24251F',
        secondary: '#737469',
        muted: '#96968C',
      },
      fontFamily: {
        sans: ['Switzer', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}
