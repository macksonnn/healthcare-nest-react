import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="text-center py-16">
      <h1 className="text-3xl font-bold text-slate-800 mb-4">
        Sistema de Gestão Healthcare
      </h1>
      <p className="text-slate-600 mb-8 max-w-xl mx-auto">
        Gerencie pacientes e consultas de forma simples e organizada.
      </p>
      <Link
        href="/patients"
        className="inline-block rounded-lg bg-primary-500 px-6 py-3 text-white font-medium hover:bg-primary-600 transition"
      >
        Ver Pacientes
      </Link>
    </div>
  );
}
