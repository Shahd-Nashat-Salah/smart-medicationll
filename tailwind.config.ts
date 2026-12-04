import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          canvas: "var(--surface-canvas)",
          card: "var(--surface-card)",
          elevated: "var(--surface-elevated)",
          subtle: "var(--surface-subtle)",
        },
        system: {
          bg: "var(--system-bg)",
          card: "var(--system-card)",
          "card-muted": "var(--system-card-muted)",
          "card-elevated": "var(--system-card-elevated)",
          border: "var(--system-border)",
          "border-strong": "var(--system-border-strong)",
        },
        border: {
          hairline: "var(--border-hairline)",
          control: "var(--border-control)",
        },
        brand: {
          deep: "var(--brand-deep)",
        },
        label: {
          primary: "var(--label-primary)",
          secondary: "var(--label-secondary)",
          tertiary: "var(--label-tertiary)",
          quaternary: "var(--label-quaternary)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          primary: "var(--accent-primary)",
          "primary-hover": "var(--accent-primary-hover)",
          "on-primary": "var(--accent-on-primary)",
          tint: "var(--accent-tint)",
          hover: "var(--accent-hover)",
          subtle: "var(--accent-subtle)",
          border: "var(--accent-border)",
          foreground: "var(--accent-foreground)",
        },
        clinical: {
          success: {
            DEFAULT: "var(--clinical-success)",
            subtle: "var(--clinical-success-subtle)",
            border: "var(--clinical-success-border)",
            text: "var(--clinical-success-text)",
          },
          warning: {
            DEFAULT: "var(--clinical-warning)",
            subtle: "var(--clinical-warning-subtle)",
            border: "var(--clinical-warning-border)",
            text: "var(--clinical-warning-text)",
          },
          danger: {
            DEFAULT: "var(--clinical-danger)",
            subtle: "var(--clinical-danger-subtle)",
            border: "var(--clinical-danger-border)",
            text: "var(--clinical-danger-text)",
          },
          info: {
            DEFAULT: "var(--clinical-info)",
            subtle: "var(--clinical-info-subtle)",
            border: "var(--clinical-info-border)",
            text: "var(--clinical-info-text)",
          },
        },
        primary: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
          900: "#0b4f48",
          950: "#042f2e",
        },
        slate: {
          750: "#283548",
          850: "#172033",
        },
      },
      spacing: {
        4.5: "1.125rem",
      },
      backdropBlur: {
        xs: "2px",
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "var(--font-arabic)",
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Text"',
          '"Segoe UI"',
          "sans-serif",
        ],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(0, 0, 0, 0.04)",
        card: "0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.03)",
        elevated: "0 8px 24px -4px rgba(0, 0, 0, 0.08), 0 3px 8px -2px rgba(0, 0, 0, 0.03)",
        dialog: "0 16px 40px -6px rgba(0, 0, 0, 0.12), 0 6px 16px -2px rgba(0, 0, 0, 0.05)",
        // Backwards compatibility mappings for existing references
        apple: "0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.03)",
        "apple-card": "0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.03)",
        "apple-elevated": "0 8px 24px -4px rgba(0, 0, 0, 0.08), 0 3px 8px -2px rgba(0, 0, 0, 0.03)",
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "18px",
        "2xl": "22px",
        // Backwards compatibility
        "apple-sm": "6px",
        "apple-md": "10px",
        "apple-lg": "14px",
        "apple-xl": "18px",
        "apple-2xl": "22px",
      },
    },
  },
  plugins: [],
};

export default config;
