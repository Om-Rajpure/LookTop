import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        looktop: {
          orange: '#FF6B00',
          'orange-hover': '#E55F00',
          'orange-light': '#FFF4ED',
          black: '#111114',
          dark: '#0D0D10',
          ivory: '#F4F1EB',
          champagne: '#FF6B00',
          beige: '#F3ECE4',
          stone: '#E7E3DC',
          white: '#FFFFFF',
          slate: '#656565',
          'card-gray': '#F6F6F8',
        },
      },
      fontFamily: {
        display: ['var(--font-manrope)', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        body: ['var(--font-inter)', 'sans-serif'],
        price: ['var(--font-inter)', 'sans-serif'],
      },
      aspectRatio: {
        'portrait-card': '3/4',
        'portrait-gallery': '4/5',
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};

export default config;
