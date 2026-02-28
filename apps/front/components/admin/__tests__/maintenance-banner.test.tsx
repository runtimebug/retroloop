import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MaintenanceBanner } from '../maintenance-banner';
import { apiClient } from '../../../lib/api-client';

// Mock framer-motion
jest.mock('framer-motion', () => ({
	motion: {
		div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => (
			<div {...props}>{children}</div>
		),
	},
}));

// Mock sonner
jest.mock('sonner', () => ({
	toast: {
		success: jest.fn(),
		error: jest.fn(),
	},
}));

// Mock lucide-react icons
jest.mock('lucide-react/dist/esm/icons/alert-triangle', () => {
	return function MockAlertTriangle(props: Record<string, unknown>) {
		return <span data-testid="alert-triangle-icon" {...props} />;
	};
});
jest.mock('lucide-react/dist/esm/icons/power', () => {
	return function MockPower(props: Record<string, unknown>) {
		return <span data-testid="power-icon" {...props} />;
	};
});

// Mock Button component
jest.mock('../../ui/button', () => ({
	Button: ({
		children,
		onClick,
		disabled,
		...props
	}: React.PropsWithChildren<Record<string, unknown>>) => (
		<button onClick={onClick as React.MouseEventHandler} disabled={disabled as boolean} {...props}>
			{children}
		</button>
	),
}));

// Mock API client
jest.mock('../../../lib/api-client', () => ({
	apiClient: {
		toggleMaintenanceMode: jest.fn(),
	},
}));

// eslint-disable-next-line @typescript-eslint/unbound-method
const mockToggleMaintenanceMode = apiClient.toggleMaintenanceMode as jest.Mock;

describe('MaintenanceBanner', () => {
	const mockOnToggle = jest.fn();

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('shows inactive state when maintenance is disabled', () => {
		render(<MaintenanceBanner enabled={false} message="" onToggle={mockOnToggle} />);

		expect(screen.getByText(/operating normally/i)).toBeInTheDocument();
		expect(screen.getByText('Enable Maintenance')).toBeInTheDocument();
	});

	it('shows active state when maintenance is enabled', () => {
		render(
			<MaintenanceBanner enabled={true} message="Scheduled downtime" onToggle={mockOnToggle} />,
		);

		expect(screen.getByText('Maintenance Mode Active')).toBeInTheDocument();
		expect(screen.getByText('Scheduled downtime')).toBeInTheDocument();
		expect(screen.getByText('Disable Maintenance')).toBeInTheDocument();
	});

	it('calls toggle when button is clicked', async () => {
		mockToggleMaintenanceMode.mockResolvedValue({ success: true, enabled: true });

		render(<MaintenanceBanner enabled={false} message="" onToggle={mockOnToggle} />);

		fireEvent.click(screen.getByText('Enable Maintenance'));

		await waitFor(() => {
			expect(mockToggleMaintenanceMode).toHaveBeenCalledWith(true);
		});
	});
});
