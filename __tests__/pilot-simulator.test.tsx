import '@testing-library/jest-dom';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { PilotSimulator } from '@/components/research/PilotSimulator';
import { INPUT_KEYS, PLACEHOLDER_TAG } from '@/lib/pilot-model';

// recharts' ResponsiveContainer needs ResizeObserver, which jsdom lacks.
beforeAll(() => {
  (global as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('PilotSimulator', () => {
  it('tags every default input as a placeholder', () => {
    render(<PilotSimulator onClose={() => {}} />);
    expect(screen.getAllByText(PLACEHOLDER_TAG)).toHaveLength(INPUT_KEYS.length * 3);
    expect(screen.getByText(new RegExp(`${INPUT_KEYS.length * 3} of ${INPUT_KEYS.length * 3} inputs are still placeholders`))).toBeInTheDocument();
  });

  it('drops the tag once an input is edited, and Reset restores it', () => {
    render(<PilotSimulator onClose={() => {}} />);
    const input = screen.getByLabelText('Base: Eligible users') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1234' } });
    expect(screen.getAllByText(PLACEHOLDER_TAG)).toHaveLength(INPUT_KEYS.length * 3 - 1);

    fireEvent.click(screen.getByRole('button', { name: 'Reset to placeholders' }));
    expect((screen.getByLabelText('Base: Eligible users') as HTMLInputElement).value).toBe('1000');
    expect(screen.getAllByText(PLACEHOLDER_TAG)).toHaveLength(INPUT_KEYS.length * 3);
  });

  it('shows a visible warning when contribution per order is negative', () => {
    render(<PilotSimulator onClose={() => {}} />);
    expect(screen.queryByText(/Negative contribution per order/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('High: Discount per order'), { target: { value: '500' } });
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText(/Negative contribution per order/)).toBeInTheDocument();
    expect(alert).toHaveTextContent('High');
  });

  it('enters rates as percentages', () => {
    render(<PilotSimulator onClose={() => {}} />);
    expect((screen.getByLabelText('Base: Awareness rate') as HTMLInputElement).value).toBe('40');
  });

  it('blocks results and export on invalid input', () => {
    render(<PilotSimulator onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText('Low: Awareness rate'), { target: { value: '150' } });
    expect(screen.getByText(/Low: Awareness rate: must be between 0% and 100%/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
    expect(screen.queryByText('Results per month')).not.toBeInTheDocument();
  });
});
