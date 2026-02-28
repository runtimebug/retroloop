import { render, screen } from '@testing-library/react';
import { AdminSidebar } from '../admin-sidebar';

// Mock lucide-react icons
jest.mock('lucide-react/dist/esm/icons/layout-dashboard', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});
jest.mock('lucide-react/dist/esm/icons/users', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});
jest.mock('lucide-react/dist/esm/icons/building-2', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});
jest.mock('lucide-react/dist/esm/icons/bar-chart-3', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});
jest.mock('lucide-react/dist/esm/icons/trending-up', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});
jest.mock('lucide-react/dist/esm/icons/file-text', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});
jest.mock('lucide-react/dist/esm/icons/arrow-left', () => {
	return function MockIcon() {
		return <span data-testid="icon" />;
	};
});

describe('AdminSidebar', () => {
	it('renders the admin panel heading', () => {
		render(<AdminSidebar />);
		expect(screen.getByText('Admin Panel')).toBeInTheDocument();
	});

	it('renders all navigation links', () => {
		render(<AdminSidebar />);

		expect(screen.getByText('Overview')).toBeInTheDocument();
		expect(screen.getByText('Users')).toBeInTheDocument();
		expect(screen.getByText('Workspaces')).toBeInTheDocument();
		expect(screen.getByText('Retrospectives')).toBeInTheDocument();
		expect(screen.getByText('Audit Logs')).toBeInTheDocument();
	});

	it('renders the back to app link', () => {
		render(<AdminSidebar />);

		const backLink = screen.getByText('Back to App');
		expect(backLink).toBeInTheDocument();
		expect(backLink.closest('a')).toHaveAttribute('href', '/dashboard');
	});

	it('renders navigation with correct aria label', () => {
		render(<AdminSidebar />);

		const nav = screen.getByRole('navigation', { name: 'Admin navigation' });
		expect(nav).toBeInTheDocument();
	});

	it('links to correct admin routes', () => {
		render(<AdminSidebar />);

		expect(screen.getByText('Overview').closest('a')).toHaveAttribute('href', '/admin');
		expect(screen.getByText('Users').closest('a')).toHaveAttribute('href', '/admin/users');
		expect(screen.getByText('Workspaces').closest('a')).toHaveAttribute(
			'href',
			'/admin/workspaces',
		);
		expect(screen.getByText('Audit Logs').closest('a')).toHaveAttribute(
			'href',
			'/admin/audit-logs',
		);
	});
});
