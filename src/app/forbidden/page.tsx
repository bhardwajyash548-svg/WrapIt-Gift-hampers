import Link from "next/link";

export const metadata = { title: "Access restricted" };

export default function Forbidden() {
  return (
    <section className="container-luxe flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="eyebrow">403 · Access restricted</p>
      <h1 className="mt-4 text-6xl">This room is for the atelier team.</h1>
      <p className="mt-4 max-w-md text-taupe">Your account doesn&apos;t have permission to view this page.</p>
      <Link href="/" className="btn-primary mt-10">Return to the boutique</Link>
    </section>
  );
}
