// next/image loader that delegates resizing to Unsplash's own image CDN (imgix-based),
// avoiding a slow round-trip through the Next.js optimizer.
export default function unsplashLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  if (!src.startsWith("https://images.unsplash.com/")) return src;
  const url = new URL(src);
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "crop");
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 75));
  return url.toString();
}
