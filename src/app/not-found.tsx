import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-luxe flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-4 text-6xl">We couldn&apos;t find that page.</h1>
      <p className="mt-4 max-w-md text-taupe">It may have been moved, or it may not be yours to see.</p>
      <Link href="/hampers" className="btn-primary mt-10">Browse hampers</Link>
    </section>
  );
}
