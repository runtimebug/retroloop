import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../status-badge';

describe('StatusBadge', () => {
	it('renders children text', () => {
		render(<StatusBadge variant="active">Active</StatusBadge>);
		expect(screen.getByText('Active')).toBeInTheDocument();
	});

	it.each(['active', 'suspended', 'admin', 'verified', 'unverified', 'public', 'private'] as const)(
		'renders %s variant without error',
		(variant) => {
			const { container } = render(<StatusBadge variant={variant}>Label</StatusBadge>);
			expect(container.querySelector('span')).toBeInTheDocument();
		},
	);

	it('applies custom className', () => {
		const { container } = render(
			<StatusBadge variant="active" className="custom-class">
				Active
			</StatusBadge>,
		);
		expect(container.querySelector('.custom-class')).toBeInTheDocument();
	});

	it('applies variant-specific styles', () => {
		const { container } = render(<StatusBadge variant="suspended">Suspended</StatusBadge>);
		const span = container.querySelector('span');
		expect(span?.className).toContain('text-red-600');
	});
});
