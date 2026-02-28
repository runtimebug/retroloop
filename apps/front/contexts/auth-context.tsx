'use client';

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User } from '@retro/shared-types';
import { apiClient } from '../lib/api-client';

interface AuthContextType {
	user: User | null;
	isLoading: boolean;
	isAuthenticated: boolean;
	login: (email: string, password: string) => Promise<void>;
	register: (name: string, email: string, password: string) => Promise<void>;
	loginAsAnonymous: (displayName: string, retroId: string) => Promise<void>;
	logout: () => Promise<void>;
	forgotPassword: (email: string) => Promise<{ success: boolean; message: string }>;
	resetPassword: (token: string, password: string) => Promise<void>;
	updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		const initAuth = async () => {
			try {
				// Check if user is authenticated by fetching profile
				// The httpOnly cookie is automatically sent with the request
				const profile = await apiClient.getProfile();
				setUser(profile);
			} catch {
				// Not authenticated or token expired - this is expected for logged-out users
				setUser(null);
			} finally {
				setIsLoading(false);
			}
		};

		void initAuth();
	}, []);

	const login = async (email: string, password: string) => {
		const response = await apiClient.login(email, password);
		// Token is now stored in httpOnly cookie by the server
		// Dispatch event to notify WebSocket context
		if (typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent('auth:tokenChanged'));
		}
		setUser(response.user);
	};

	const register = async (name: string, email: string, password: string) => {
		// Capture UTM parameters from the URL for signup source attribution
		const signupSource: Record<string, string> = {};
		if (typeof window !== 'undefined') {
			const params = new URLSearchParams(window.location.search);
			const source = params.get('source') || params.get('ref');
			if (source) signupSource.source = source;
			for (const key of ['utm_source', 'utm_medium', 'utm_campaign'] as const) {
				const val = params.get(key);
				if (val) signupSource[key] = val;
			}
		}

		const response = await apiClient.register(
			email,
			password,
			name,
			Object.keys(signupSource).length > 0 ? signupSource : undefined,
		);
		// Token is now stored in httpOnly cookie by the server
		// Dispatch event to notify WebSocket context
		if (typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent('auth:tokenChanged'));
		}
		setUser(response.user);
	};

	const loginAsAnonymous = async (displayName: string, retroId: string) => {
		const response = await apiClient.loginAnonymous(displayName, retroId);
		// Token is now stored in httpOnly cookie by the server
		// Dispatch event to notify WebSocket context
		if (typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent('auth:tokenChanged'));
		}
		setUser(response.user);
	};

	const logout = async () => {
		try {
			await apiClient.logout();
		} catch {
			// Ignore errors during logout
		} finally {
			setUser(null);
		}
	};

	const forgotPassword = async (email: string) => {
		return apiClient.forgotPassword(email);
	};

	const resetPassword = async (token: string, password: string) => {
		const response = await apiClient.resetPassword(token, password);
		// Token is now stored in httpOnly cookie by the server
		// Dispatch event to notify WebSocket context
		if (typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent('auth:tokenChanged'));
		}
		setUser(response.user);
	};

	const updateUser = (updatedUser: User) => {
		setUser(updatedUser);
	};

	const value = {
		user,
		isLoading,
		isAuthenticated: !!user,
		login,
		register,
		loginAsAnonymous,
		logout,
		forgotPassword,
		resetPassword,
		updateUser,
	};

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
}
