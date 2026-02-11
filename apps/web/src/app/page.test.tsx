import { render, screen } from '@testing-library/react';
import HomePage from './page';

describe('HomePage', () => {
  it('renders title and link to patients', () => {
    render(<HomePage />);
    expect(screen.getByText(/Sistema de Gestão Healthcare/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver Pacientes/i })).toBeInTheDocument();
  });

  it('link to patients has correct href', () => {
    render(<HomePage />);
    const link = screen.getByRole('link', { name: /Ver Pacientes/i });
    expect(link).toHaveAttribute('href', '/patients');
  });
});
