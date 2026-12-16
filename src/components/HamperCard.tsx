import Image from "next/image";
import Link from "next/link";
import { formatINR } from "@/lib/rules";
import { Stars } from "./ui/Stars";

type Props = {
  hamper: {
    slug: string; name: string; tagline: string; price: number; imageUrl: string; category: string;
    ratingAvg: number; ratingCount: number; _count?: { items: number };
  };
  priority?: boolean;
};

export function HamperCard({ hamper, priority }: Props) {
  return (
    <Link href={`/hampers/${hamper.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
        <Image
          src={hamper.imageUrl}
          alt={hamper.name}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
          className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
        />
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-alabaster/95 py-3 text-center text-[11px] uppercase tracking-[0.22em] transition-transform duration-500 group-hover:translate-y-0 group-focus-visible:translate-y-0">
          View hamper
        </div>
        <span className="absolute left-4 top-4 bg-alabaster/90 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em]">{hamper.category}</span>
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[26px] leading-tight transition-colors group-hover:text-gold">{hamper.name}</h3>
          <p className="mt-1 text-sm text-taupe">{hamper.tagline}</p>
        </div>
        <p className="price shrink-0 pt-1 text-[15px]">{formatINR(hamper.price)}</p>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-taupe">
        {hamper.ratingCount > 0 ? (
          <>
            <Stars value={hamper.ratingAvg} size={12} />
            <span className="price">{hamper.ratingAvg.toFixed(1)} · {hamper.ratingCount} review{hamper.ratingCount === 1 ? "" : "s"}</span>
          </>
        ) : (
          <span>No reviews yet</span>
        )}
        {hamper._count && <span className="ml-auto">{hamper._count.items} pieces</span>}
      </div>
    </Link>
  );
}
