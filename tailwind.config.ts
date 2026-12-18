import type { Config } from 'tailwindcss';
import type { PluginAPI } from 'tailwindcss/types/config';
import animate from 'tailwindcss-animate';

export default {
    darkMode: 'class',
    content: [
        './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            screens: {
                'xs': '475px',
            },
            colors: {
                // Main theme colors based on cinematic vibe
                background: '#F6F6F4',
                'dark-background': '#1c1c1c',    // Dark Charcoal
                'background-secondary': '#bdc3c7', // Smoke Grey
                'dark-background-secondary': '#000000', // Deep Black
                text: '#bdc3c7',                // Smoke Grey
                'dark-text': '#1a1a1a',
                'text-secondary': '#7f8c8d',
                'dark-text-secondary': '#95a5a6',
                
                // Primary action colors
                primary: '#e74c3c',             // Crimson Red
                'dark-primary': '#c0392b',      // Darker Crimson
                secondary: '#f39c12',           // Golden Yellow
                'dark-secondary': '#d35400',    // Darker Golden
                accent: '#e67e22',              // Orange accent
                'dark-accent': '#d35400',

                // Status colors
                success: '#27ae60',
                'dark-success': '#2ecc71',
                warning: '#f39c12',
                'dark-warning': '#f1c40f',
                error: '#e74c3c',
                'dark-error': '#c0392b'
            },
            animation: {
                'fade-in': 'fadeIn 0.8s ease-out forwards',
                'slide-up': 'slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                'zoom-in': 'zoomIn 0.4s ease-out',
                'delay-200': 'none 200ms',
                'delay-300': 'none 300ms',
                "caret-blink": "caret-blink 1.25s ease-out infinite",
            },
            keyframes: {
                fadeIn: {
                    'from': { opacity: '0' },
                    'to': { opacity: '1' }
                },
                slideUp: {
                    'from': { transform: 'translateY(30px)', opacity: '0' },
                    'to': { transform: 'translateY(0)', opacity: '1' }
                },
                zoomIn: {
                    '0%': { transform: 'scale(0.95)', opacity: '0' },
                    '100%': { transform: 'scale(1)', opacity: '1' }
                },
                "caret-blink": {
                    "0%,70%,100%": { opacity: "1" },
                    "20%,50%": { opacity: "0" },
                  },
            }
        },
    },
    plugins: [animate,
        addVariablesForColors
    ],
    
} satisfies Config;

type ColorValue = string | { [shade: string]: ColorValue };

// Flatten nested palettes the way tailwind's own flattenColorPalette does:
// { red: { 500: '#…' } } becomes { 'red-500': '#…' }, and a DEFAULT shade
// keeps the bare colour name.
function flattenColorPalette(colors: Record<string, ColorValue>, prefix = ''): Record<string, string> {
    const flat: Record<string, string> = {};
    for (const [name, value] of Object.entries(colors)) {
      const key = prefix ? `${prefix}-${name}` : name;
      if (typeof value === 'string') {
        flat[key] = value;
      } else {
        for (const [shade, shadeValue] of Object.entries(value)) {
          if (typeof shadeValue === 'string') {
            flat[shade === 'DEFAULT' ? key : `${key}-${shade}`] = shadeValue;
          } else {
            Object.assign(flat, flattenColorPalette({ [shade]: shadeValue }, key));
          }
        }
      }
    }
    return flat;
}

function addVariablesForColors({ addBase, theme }: PluginAPI) {
    const allColors = flattenColorPalette(theme("colors") as Record<string, ColorValue>);
    const newVars = Object.fromEntries(
      Object.entries(allColors).map(([key, val]) => [`--${key}`, val])
    );
   
    addBase({
      ":root": newVars,
    });
  }