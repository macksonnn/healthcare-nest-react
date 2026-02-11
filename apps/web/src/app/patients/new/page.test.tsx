import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewPatientPage from './page';

// Mock next/navigation
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock API
const mockCreatePatient = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { createPatient: (...args: unknown[]) => mockCreatePatient(...args) },
}));

describe('NewPatientPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders form with name, email, date fields and submit button', () => {
    render(<NewPatientPage />);
    expect(screen.getByLabelText(/Nome completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Data de nascimento/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Criar/i })).toBeInTheDocument();
  });

  it('shows error when API fails', async () => {
    mockCreatePatient.mockRejectedValue(new Error('Email already exists'));
    render(<NewPatientPage />);
    await userEvent.type(screen.getByLabelText(/Nome completo/i), 'Maria Silva');
    await userEvent.type(screen.getByLabelText(/Email/i), 'maria@test.com');
    await userEvent.type(screen.getByLabelText(/Data de nascimento/i), '1990-05-15');
    await userEvent.click(screen.getByRole('button', { name: /Criar/i }));
    expect(await screen.findByText(/Email already exists/i)).toBeInTheDocument();
  });
});
