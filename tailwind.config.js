/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Surfaces (pure black theme, wide contrast gaps) ────────────────────
        background: '#000000',   // page background
        surface: '#111111',   // card / sidebar base
        surfaceHigh: '#1c1c1c',   // elevated: calendar, modal, tooltip, input
        overlay: '#282828',   // hover state, top-level popups
        overlayHigh: '#333333',   // pressed / very prominent hover

        // ── Borders ────────────────────────────────────────────────────────────
        border: '#222222',  // subtle dividers
        borderStrong: '#363636',  // input outlines, visible edges

        // ── Text ───────────────────────────────────────────────────────────────
        textMain: '#f0f0f0',
        textMuted: '#909090',
        textFaint: '#555555',

        // ── Primary action (white on black) ────────────────────────────────────
        primary: '#f0f0f0',
        primaryHover: '#ffffff',

        // ── Danger ─────────────────────────────────────────────────────────────
        danger: '#f87171',

        // ── Backward compat ────────────────────────────────────────────────────
        panel: '#111111',
      },
      borderRadius: {
        // ── Raw scale ──────────────────────────────
        sm:   '4px',
        md:   '8px',
        lg:   '12px',
        xl:   '18px',
        '2xl':'24px',

        // ── Semantic tokens (use these in components) ──
        // All interactive controls: buttons, inputs, search bars, selects, date picker trigger
        control: '10px',
        // All card/panel/section containers: stat cards, task cards, history cards, modals, calendar, settings sections
        card:    '16px',
      },
      fontFamily: {
        sans: [ 'Inter', 'system-ui', 'sans-serif' ],
      },
      fontSize: {
        '2xs': [ '0.65rem', { lineHeight: '1rem' } ],
      },
      boxShadow: {
        'pop': '0 8px 32px rgba(0,0,0,0.8)',
        'card': '0 1px 4px rgba(0,0,0,0.5)',
      },
      transitionDuration: {
        '120': '120ms',
      },
    },
  },
  plugins: [],
}
