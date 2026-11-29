import { argbFromHex, hexFromArgb, TonalPalette } from "@material/material-color-utilities";

export const tagColorNames = [
  "default",
  "gray",
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red",
] as const;
export type TagColor = (typeof tagColorNames)[number];
export type TagColors = Record<string, TagColor>;

const seeds = {
  gray: "#777777",
  brown: "#795548",
  orange: "#e65100",
  yellow: "#a68b00",
  green: "#388e3c",
  blue: "#1976d2",
  purple: "#7b1fa2",
  pink: "#c2185b",
  red: "#c62828",
};
/** Material HCT tonal pairs: 90/10 for light, 30/90 for dark. Labels keep meaning without color. */
export const tagColorTones = Object.fromEntries(
  Object.entries(seeds).map(([name, seed]) => {
    const palette =
      name === "gray"
        ? TonalPalette.fromHueAndChroma(0, 0)
        : TonalPalette.fromInt(argbFromHex(seed));
    return [
      name,
      {
        light: hexFromArgb(palette.tone(90)),
        onLight: hexFromArgb(palette.tone(10)),
        dark: hexFromArgb(palette.tone(30)),
        onDark: hexFromArgb(palette.tone(90)),
      },
    ];
  }),
) as Record<
  Exclude<TagColor, "default">,
  { light: string; onLight: string; dark: string; onDark: string }
>;
