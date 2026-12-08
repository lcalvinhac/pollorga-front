import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
    darkMode: ["class"],
    content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
		fontFamily: {
			sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
			mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
		},
		boxShadow: {
			card: "0 1px 2px 0 rgba(29, 38, 51, 0.04), 0 1px 3px 0 rgba(29, 38, 51, 0.06)",
			lift: "0 4px 12px -2px rgba(29, 38, 51, 0.10), 0 2px 4px -2px rgba(29, 38, 51, 0.06)",
			inset: "inset -2px 2px 2px 0 rgba(186, 186, 186, 0.25), inset 2px -2px 2px 0 rgba(186, 186, 186, 0.25) ",
			"right-md": "2px 0 2px 0 rgba(217, 217, 217, 0.5);",
			"bottom-md": "0 2px 2px 0 rgba(217, 217, 217, 0.5);"
		},
  		colors: {
			backgroundLight: 'hsl(var(--background-light))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))',
  				soft: 'hsl(var(--destructive-soft))'
  			},
  			brand: {
  				DEFAULT: 'hsl(var(--brand))',
  				soft: 'hsl(var(--brand-soft))'
  			},
  			gold: {
  				DEFAULT: 'hsl(var(--gold))',
  				soft: 'hsl(var(--gold-soft))'
  			},
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				soft: 'hsl(var(--success-soft))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		}
  	}
  },
  plugins: [
    tailwindcssAnimate,
    // tailwindcss-font-inter ships no type declarations, so it stays a require().
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("tailwindcss-font-inter"),
  ],
} satisfies Config;
