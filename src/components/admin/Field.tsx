export function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label-luxe">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ImagePreview({ url }: { url: string }) {
  if (!url.startsWith("https://images.unsplash.com/")) return <div className="flex aspect-[4/5] items-center justify-center bg-ivory text-xs text-taupe">Image preview</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="Preview" className="aspect-[4/5] w-full object-cover" />;
}
