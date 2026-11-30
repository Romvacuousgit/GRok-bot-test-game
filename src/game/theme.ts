export const theme = {
  bg: 0x141a2e,
  panel: 0x241c14,
  amber: 0xe8a23a,
  amberHover: 0xffd27a,
  sideA: 0x3c6f8c,
  sideB: 0x8c463c,
  stroke: 0xe7d7b8,
  flash: 0xfff1c9,
  ink: "#f3ead7",
  muted: "#d9cbb4",
  inkDark: "#1c140c",
  displayFont: "Creepster, Georgia, serif",
  uiFont: "Nunito, sans-serif",
} as const;

export const inkStyle = {
  fontFamily: theme.uiFont,
  color: theme.ink,
  stroke: "#1c140c",
  strokeThickness: 3,
} as const;
