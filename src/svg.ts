// README の幅いっぱいに表示する。幅 390px のスマホでは README の幅が 308px になり 0.37 倍に縮むので、字は 28 以上にする
export const WIDTH = 840;
export const PADDING = 48;

export const svg = (height: number, body: string[]): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}">${body.join("")}</svg>\n`;

// 縦につなげて 1 枚に見せるカードは、つなぎ目の側の角を丸めない
export type Piece = "single" | "first" | "middle" | "last";

export const card = (height: number, fill: string, piece: Piece = "single"): string => {
  const top = piece === "single" || piece === "first" ? 16 : 0;
  const bottom = piece === "single" || piece === "last" ? 16 : 0;
  const d = [
    `M0 ${top}A${top} ${top} 0 0 1 ${top} 0H${WIDTH - top}A${top} ${top} 0 0 1 ${WIDTH} ${top}`,
    `V${height - bottom}A${bottom} ${bottom} 0 0 1 ${WIDTH - bottom} ${height}H${bottom}A${bottom} ${bottom} 0 0 1 0 ${height - bottom}Z`,
  ].join("");
  return `<path d="${d}" fill="${fill}"/>`;
};

export const hline = (y: number, stroke: string): string =>
  `<line x1="${PADDING}" y1="${y}" x2="${WIDTH - PADDING}" y2="${y}" stroke="${stroke}" stroke-width="2"/>`;
