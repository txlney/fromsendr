// Tailwind build config (standalone CLI v3.4.17, see CLAUDE.md for the build command).
// `content` lists every file whose class names should end up in tailwind.css:
// the pages, plus the scripts that add classes at runtime (e.g. work.js).
module.exports = {
  content: ['./*.html', './case-studies/*.html', './script.js', './work.js'],
  // hover: / group-hover: classes only apply on devices with a real hover (wrapped in
  // @media (hover: hover) and (pointer: fine)), so a tap on a phone doesn't leave them stuck on
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      // desk: = the desktop hover nav; the exact opposite of the phone/tablet pill query in
      // styles.css (1024px+ and not a finger-only device). Nav markup only.
      screens: {
        desk: { raw: '(min-width: 1024px) and (hover: hover), (min-width: 1024px) and (pointer: fine), (min-width: 1024px) and (pointer: none)' },
      },
      colors: {
        paper: '#FAFAF8',
        paperdark: '#EFEFEA',
        ink: '#1C1C1A',
        stone: '#6B6B64',
        blue: '#2D7DD2',
        platinum: '#E8E9ED',
        silver: '#C5C5C5',
        navy: '#011627',
        orange: '#EB4511',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['"Poppins"', 'sans-serif'],
      },
    },
  },
};
