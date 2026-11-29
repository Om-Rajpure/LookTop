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
          black: '#171717',
          ivory: '#F4F1EB',
          champagne: '#C5A46D',
          stone: '#E7E3DC',
          white: '#FFFFFF',
          slate: '#656565',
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
