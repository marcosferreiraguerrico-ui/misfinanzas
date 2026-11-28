import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-5xl font-bold text-brand-700">404</p>
      <h1 className="mt-2 text-lg font-semibold text-slate-900">Esta página no existe</h1>
      <Link href="/" className="mt-6 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-800">
        Ir al panel principal
      </Link>
    </div>
  );
}
