/** Black or white, the one that is easier to read on this color. */
export function inkOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000000" : "#ffffff";
}

export const isColor = (color?: string | null): color is string => /^#[0-9a-f]{6}$/i.test(color ?? "");

export const label = (color: string | null | undefined, brand: string) => {
  const background = isColor(color) ? color : brand;
  return { "--label": background, "--label-ink": inkOn(background) } as React.CSSProperties;
};
