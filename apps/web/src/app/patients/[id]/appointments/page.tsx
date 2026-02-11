'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api, type Patient, type Appointment } from '@/lib/api';

const STATUS_LABEL: Record<string, string> = {
  SCHEDULED: 'Agendada',
  CANCELLED: 'Cancelada',
  COMPLETED: 'Realizada',
};

export default function PatientAppointmentsPage() {
  const params = useParams();
  const patientId = params.id as string;
  const [patient, setPatient] = useState<Patient | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ scheduledAt: '', notes: '' });

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([api.getPatient(patientId), api.getPatientAppointments(patientId)])
      .then(([p, list]) => {
        setPatient(p);
        setAppointments(list);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Erro ao carregar'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [patientId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createAppointment({
        patientId,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        notes: form.notes || undefined,
      });
      setForm({ scheduledAt: '', notes: '' });
      setShowForm(false);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao criar consulta');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !patient)
    return <div className="py-12 text-center text-slate-500">Carregando...</div>;
  if (error && !patient)
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-700">
        {error}
      </div>
    );
  if (!patient) return null;

  return (
    <div>
      <div className="mb-6">
        <Link href={`/patients/${patientId}`} className="text-primary-600 hover:underline">
          ← Voltar ao paciente
        </Link>
      </div>
      <h1 className="text-2xl font-bold text-slate-800 mb-2">
        Consultas – {patient.fullName}
      </h1>
      <p className="text-slate-600 mb-6">{patient.email}</p>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6">
        <button
          type="button"
          onClick={() => setShowForm((x) => !x)}
          className="rounded-lg bg-primary-500 px-4 py-2 text-white font-medium hover:bg-primary-600 transition"
        >
          {showForm ? 'Cancelar' : 'Nova consulta'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Agendar consulta</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Data e hora
              </label>
              <input
                type="datetime-local"
                required
                value={form.scheduledAt}
                onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-primary-500 px-4 py-2 text-white font-medium hover:bg-primary-600 transition disabled:opacity-50"
            >
              {submitting ? 'Salvando...' : 'Agendar'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {appointments.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-500">
            Nenhuma consulta cadastrada.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {appointments.map((apt) => (
              <li key={apt.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-medium text-slate-800">
                    {new Date(apt.scheduledAt).toLocaleString('pt-BR')}
                  </p>
                  {apt.notes && (
                    <p className="text-sm text-slate-600">{apt.notes}</p>
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    apt.status === 'COMPLETED'
                      ? 'bg-green-100 text-green-800'
                      : apt.status === 'CANCELLED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {STATUS_LABEL[apt.status] ?? apt.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
