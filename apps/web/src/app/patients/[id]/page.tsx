'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Patient } from '@/lib/api';

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', dateOfBirth: '' });

  useEffect(() => {
    let cancelled = false;
    api
      .getPatient(id)
      .then((p) => {
        if (!cancelled) {
          setPatient(p);
          setForm({
            fullName: p.fullName,
            email: p.email,
            dateOfBirth: p.dateOfBirth.slice(0, 10),
          });
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Erro ao carregar');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updatePatient(patient.id, form);
      setPatient(updated);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao atualizar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-slate-500">Carregando...</div>;
  if (error && !patient)
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-700">
        {error}
      </div>
    );
  if (!patient) return null;

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Link href="/patients" className="text-primary-600 hover:underline">
          ← Voltar
        </Link>
        <Link
          href={`/patients/${id}/appointments`}
          className="text-slate-600 hover:underline"
        >
          Ver consultas
        </Link>
      </div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Detalhes do Paciente</h1>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      {!editing ? (
        <div className="max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-slate-600">
            <span className="font-medium text-slate-800">Nome:</span> {patient.fullName}
          </p>
          <p className="mt-2 text-slate-600">
            <span className="font-medium text-slate-800">Email:</span> {patient.email}
          </p>
          <p className="mt-2 text-slate-600">
            <span className="font-medium text-slate-800">Nascimento:</span>{' '}
            {new Date(patient.dateOfBirth).toLocaleDateString('pt-BR')}
          </p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-6 rounded-lg bg-primary-500 px-4 py-2 text-white font-medium hover:bg-primary-600 transition"
          >
            Editar
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-md space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nome</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.fullName}
              onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nascimento</label>
            <input
              type="date"
              required
              value={form.dateOfBirth}
              onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary-500 px-4 py-2 text-white font-medium hover:bg-primary-600 transition disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
