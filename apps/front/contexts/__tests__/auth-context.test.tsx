/* eslint-disable @typescript-eslint/unbound-method */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../auth-context';
import { apiClient } from '../../lib/api-client';

// Mock the API client
jest.mock('../../lib/api-client', () => ({
	apiClient: {
		getProfile: jest.fn(),
		login: jest.fn(),
		register: jest.fn(),
		loginAnonymous: jest.fn(),
		logout: jest.fn(),
		forgotPassword: jest.fn(),
		resetPassword: jest.fn(),
	},
}));

const mockedApiClient = jest.mocked(apiClient);

const mockUser = {
	id: '1',
	email: 'test@example.com',
	name: 'Test User',
	role: 'user',
	isAnonymous: false,
	createdAt: new Date(),
	updatedAt: new Date(),
};

// Test component that uses the auth context
function TestComponent() {
	const { user, isLoading, isAuthenticated, login, logout } = useAuth();

	if (isLoading) {
		return <div>Loading...</div>;
	}

	const handleLogin = () => {
		void login('test@example.com', 'password');
	};

	const handleLogout = () => {
		void logout();
	};

	return (
		<div>
			<div data-testid="authenticated">{isAuthenticated ? 'Yes' : 'No'}</div>
			<div data-testid="user-email">{user?.email || 'None'}</div>
			<button onClick={handleLogin}>Login</button>
			<button onClick={handleLogout}>Logout</button>
		</div>
	);
}

describe('AuthContext', () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	describe('useAuth hook', () => {
		it('throws error when used outside AuthProvider', () => {
			// Suppress console.error for this test
			const originalError = console.error;
			console.error = jest.fn();

			expect(() => {
				render(<TestComponent />);
			}).toThrow('useAuth must be used within an AuthProvider');

			console.error = originalError;
		});
	});

	describe('AuthProvider', () => {
		it('initializes with loading state', () => {
			mockedApiClient.getProfile.mockImplementation(() => new Promise(() => {}));

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			expect(screen.getByText('Loading...')).toBeInTheDocument();
		});

		it('sets user when profile fetch succeeds', async () => {
			mockedApiClient.getProfile.mockResolvedValue(mockUser);

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('Yes');
				expect(screen.getByTestId('user-email')).toHaveTextContent('test@example.com');
			});
		});

		it('sets user to null when profile fetch fails', async () => {
			mockedApiClient.getProfile.mockRejectedValue(new Error('Not authenticated'));

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('No');
				expect(screen.getByTestId('user-email')).toHaveTextContent('None');
			});
		});

		it('handles login successfully', async () => {
			mockedApiClient.getProfile.mockRejectedValue(new Error('Not authenticated'));
			mockedApiClient.login.mockResolvedValue({ user: mockUser });

			const user = userEvent.setup();

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			// Wait for initial load
			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('No');
			});

			// Login
			await user.click(screen.getByText('Login'));

			await waitFor(() => {
				expect(apiClient.login).toHaveBeenCalledWith('test@example.com', 'password');
				expect(screen.getByTestId('authenticated')).toHaveTextContent('Yes');
				expect(screen.getByTestId('user-email')).toHaveTextContent('test@example.com');
			});
		});

		it('dispatches auth:tokenChanged event on login', async () => {
			mockedApiClient.getProfile.mockRejectedValue(new Error('Not authenticated'));
			mockedApiClient.login.mockResolvedValue({ user: mockUser });

			const eventListener = jest.fn();
			window.addEventListener('auth:tokenChanged', eventListener);

			const user = userEvent.setup();

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			// Wait for initial load
			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('No');
			});

			// Login
			await user.click(screen.getByText('Login'));

			await waitFor(() => {
				expect(eventListener).toHaveBeenCalled();
			});

			window.removeEventListener('auth:tokenChanged', eventListener);
		});

		it('handles logout successfully', async () => {
			mockedApiClient.getProfile.mockResolvedValue(mockUser);
			mockedApiClient.logout.mockResolvedValue({ success: true });

			const user = userEvent.setup();

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			// Wait for initial load with user
			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('Yes');
			});

			// Logout
			await user.click(screen.getByText('Logout'));

			await waitFor(() => {
				expect(apiClient.logout).toHaveBeenCalled();
				expect(screen.getByTestId('authenticated')).toHaveTextContent('No');
				expect(screen.getByTestId('user-email')).toHaveTextContent('None');
			});
		});

		it('handles logout even when API call fails', async () => {
			mockedApiClient.getProfile.mockResolvedValue(mockUser);
			mockedApiClient.logout.mockRejectedValue(new Error('Logout failed'));

			const user = userEvent.setup();

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			// Wait for initial load with user
			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('Yes');
			});

			// Logout
			await user.click(screen.getByText('Logout'));

			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('No');
			});
		});

		it('provides isAuthenticated as true when user exists', async () => {
			mockedApiClient.getProfile.mockResolvedValue(mockUser);

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('Yes');
			});
		});

		it('provides isAuthenticated as false when user is null', async () => {
			mockedApiClient.getProfile.mockRejectedValue(new Error('Not authenticated'));

			render(
				<AuthProvider>
					<TestComponent />
				</AuthProvider>,
			);

			await waitFor(() => {
				expect(screen.getByTestId('authenticated')).toHaveTextContent('No');
			});
		});
	});
});
