export type StudioBox = {
  id: string; slug: string; name: string; material: string; description: string;
  price: number; imageUrl: string; colorHex: string; accentHex: string;
};
export type StudioItem = {
  id: string; name: string; category: string; price: number; imageUrl: string; description: string;
  shape: "BOX" | "JAR" | "TIN" | "BAR" | "BOTTLE" | "CANDLE" | "POUCH"; accentHex: string;
};
export type CameraPreset = "studio" | "flatlay" | "card";

export const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: "studio", label: "3/4 Studio" },
  { id: "flatlay", label: "Top-Down Flatlay" },
  { id: "card", label: "Gift Card Zoom" },
];

export function thumb(url: string, w = 256): string {
  return url.replace(/([?&])w=\d+/, `$1w=${w}`);
}

export function boxFinish(slug: string, material: string): "kraft" | "noir" | "linen" {
  const s = `${slug} ${material}`.toLowerCase();
  if (s.includes("noir") || s.includes("black")) return "noir";
  if (s.includes("kraft")) return "kraft";
  return "linen";
}
