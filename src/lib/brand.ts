export const vibeCodeWordmark = "Vibe Code";

export const indexWordmark = {
  text: "Vibe Code Index",
  weight: 700,
  tracking: -0.025,
  // The sRGB value of the website's --header token for exported graphics.
  color: "#111111",
} as const;

export const indexWordmarkStyle = {
  fontFamily: "var(--font-sans)",
  fontWeight: indexWordmark.weight,
  letterSpacing: `${indexWordmark.tracking}em`,
  color: "var(--header)",
};
