export type Theme = {
  name: "light" | "dark";
  card: string;
  fg: string;
  muted: string;
  line: string;
  accent: string;
};

export const THEMES: Theme[] = [
  {
    name: "light",
    card: "#f6f8fa",
    fg: "#1f2328",
    muted: "#59636e",
    line: "#d1d9e0",
    accent: "#bc4c00",
  },
  {
    name: "dark",
    card: "#151b23",
    fg: "#f0f6fc",
    muted: "#9198a1",
    line: "#3d444d",
    accent: "#db6d28",
  },
];
