module.exports = {
  content: ["./index.html", "./app.js"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)", panel: "var(--panel)", field: "var(--field)",
        ink: "var(--ink)", muted: "var(--muted)", line: "var(--line)",
        track: "var(--track)", accent: "var(--accent)", accent2: "var(--accent2)",
        onaccent: "var(--onaccent)"
      },
      fontFamily: { sans: ['"Segoe UI"', "system-ui", "-apple-system", "Roboto", "sans-serif"] }
    }
  }
};
