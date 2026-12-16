import Image from "next/image";

export function AuthShell({ eyebrow, title, children, image }: { eyebrow: string; title: string; children: React.ReactNode; image: string }) {
  return (
    <section className="grid min-h-[calc(100dvh-110px)] lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image src={image} alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/50 to-transparent" />
        <p className="absolute bottom-12 left-12 max-w-sm font-display text-4xl italic text-alabaster">“The best gifts are the ones chosen slowly.”</p>
      </div>
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-5xl">{title}</h1>
          <div className="mt-10">{children}</div>
        </div>
      </div>
    </section>
  );
}
