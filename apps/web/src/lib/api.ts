const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export type Patient = {
  id: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  createdAt: string;
  updatedAt: string;
};

export type Appointment = {
  id: string;
  patientId: string;
  scheduledAt: string;
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedPatients = {
  data: Patient[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

class ApiClient {
  private base = API_URL;

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.base}${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (!res.ok) {
      const text = await res.text();
      let message = text;
      try {
        const json = JSON.parse(text);
        message = json.message ?? json.error ?? text;
      } catch {
        // use text as message
      }
      throw new Error(message || `HTTP ${res.status}`);
    }
    if (res.status === 204) return undefined as T;
    return res.json();
  }

  async getHealth() {
    return this.request<{ status: string; timestamp: string }>('/health');
  }

  async getPatients(params: { page?: number; limit?: number; search?: string } = {}) {
    const sp = new URLSearchParams();
    if (params.page != null) sp.set('page', String(params.page));
    if (params.limit != null) sp.set('limit', String(params.limit));
    if (params.search) sp.set('search', params.search);
    const q = sp.toString();
    return this.request<PaginatedPatients>(`/patients${q ? `?${q}` : ''}`);
  }

  async getPatient(id: string) {
    return this.request<Patient>(`/patients/${id}`);
  }

  async createPatient(data: { fullName: string; email: string; dateOfBirth: string }) {
    return this.request<Patient>('/patients', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePatient(id: string, data: Partial<{ fullName: string; email: string; dateOfBirth: string }>) {
    return this.request<Patient>(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePatient(id: string) {
    return this.request<void>(`/patients/${id}`, { method: 'DELETE' });
  }

  async getPatientAppointments(patientId: string) {
    return this.request<Appointment[]>(`/patients/${patientId}/appointments`);
  }

  async createAppointment(data: {
    patientId: string;
    scheduledAt: string;
    status?: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
    notes?: string;
  }) {
    return this.request<Appointment>('/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAppointment(
    id: string,
    data: Partial<{ patientId: string; scheduledAt: string; status: string; notes: string }>
  ) {
    return this.request<Appointment>(`/appointments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAppointment(id: string) {
    return this.request<void>(`/appointments/${id}`, { method: 'DELETE' });
  }
}

export const api = new ApiClient();
