import { render, screen } from '@testing-library/react';
import { StatCard } from '../stat-card';

// Mock framer-motion to avoid animation issues in tests
jest.mock('framer-motion', () => ({
	motion: {
		div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => (
			<div {...props}>{children}</div>
		),
	},
}));

describe('StatCard', () => {
	it('renders label and value', () => {
		render(<StatCard label="Total Users" value={150} icon={<span>icon</span>} />);

		expect(screen.getByText('Total Users')).toBeInTheDocument();
		expect(screen.getByText('150')).toBeInTheDocument();
	});

	it('renders string value', () => {
		render(<StatCard label="Status" value="Active" icon={<span>icon</span>} />);

		expect(screen.getByText('Active')).toBeInTheDocument();
	});

	it('renders description when provided', () => {
		render(
			<StatCard
				label="Total Users"
				value={150}
				icon={<span>icon</span>}
				description="42 active this week"
			/>,
		);

		expect(screen.getByText('42 active this week')).toBeInTheDocument();
	});

	it('renders trend when provided', () => {
		render(
			<StatCard
				label="Total Users"
				value={150}
				icon={<span>icon</span>}
				trend={{ value: 12, label: 'vs last week' }}
			/>,
		);

		expect(screen.getByText('+12% vs last week')).toBeInTheDocument();
	});

	it('renders negative trend correctly', () => {
		render(
			<StatCard
				label="Total Users"
				value={150}
				icon={<span>icon</span>}
				trend={{ value: -5, label: 'vs last week' }}
			/>,
		);

		expect(screen.getByText('-5% vs last week')).toBeInTheDocument();
	});

	it('formats large numbers with locale string', () => {
		render(<StatCard label="Total Cards" value={1234567} icon={<span>icon</span>} />);

		// toLocaleString may format differently depending on locale, but should be present
		expect(screen.getByText(/1.*234.*567/)).toBeInTheDocument();
	});
});
