'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { Retrospective } from '@retro/shared-types';
import { apiClient } from '../../../lib/api-client';
import { useAuth } from '../../../contexts/auth-context';

export default function JoinRetroPage() {
	const params = useParams();
	const router = useRouter();
	const retroId = params.id as string;
	const { user, loginAsAnonymous } = useAuth();

	const [retro, setRetro] = useState<Retrospective | null>(null);
	const [displayName, setDisplayName] = useState('');
	const [isLoading, setIsLoading] = useState(true);
	const [isJoining, setIsJoining] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		const loadRetro = async () => {
			try {
				// Try to load retro info (public endpoint for anonymous retros)
				const retroData = await apiClient.getPublicRetroInfo(retroId);
				setRetro(retroData);

				// If user is already logged in, redirect to retro
				if (user) {
					router.push(`/retro/${retroId}`);
					return;
				}

				// If retro is not public, redirect to login
				if (!retroData.isPublic) {
					router.push(`/login?redirect=/retro/${retroId}`);
					return;
				}
			} catch {
				setError('Retrospective not found or not accessible');
			} finally {
				setIsLoading(false);
			}
		};

		void loadRetro();
	}, [retroId, user, router]);

	const handleJoin = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!displayName.trim()) {
			setError('Please enter a display name');
			return;
		}

		setIsJoining(true);
		setError('');

		try {
			await loginAsAnonymous(displayName.trim(), retroId);
			router.push(`/retro/${retroId}`);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to join');
			setIsJoining(false);
		}
	};

	if (isLoading) {
		return (
			<div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
				<div className="text-gray-600">Loading...</div>
			</div>
		);
	}

	if (error && !retro) {
		return (
			<div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center">
				<div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4 text-center">
					<div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
						<span className="text-3xl">❌</span>
					</div>
					<h2 className="text-xl font-bold text-gray-900 mb-2">Unable to Join</h2>
					<p className="text-gray-600 mb-6">{error}</p>
					<a
						href="/login"
						className="inline-block px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
					>
						Go to Login
					</a>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
			<div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
				<div className="text-center mb-8">
					<div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
						<span className="text-4xl">🎯</span>
					</div>
					<h1 className="text-2xl font-bold text-gray-900 mb-2">Join Retrospective</h1>
					{retro && <p className="text-lg text-purple-600 font-semibold">{retro.title}</p>}
				</div>

				<form onSubmit={(e) => void handleJoin(e)} className="space-y-6">
					<div>
						<label htmlFor="displayName" className="block text-sm font-semibold text-gray-700 mb-2">
							Your Display Name
						</label>
						<input
							type="text"
							id="displayName"
							value={displayName}
							onChange={(e) => setDisplayName(e.target.value)}
							placeholder="Enter your name"
							className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-lg"
							autoFocus
							maxLength={50}
						/>
						<p className="mt-2 text-xs text-gray-500">
							This name will be visible to other participants
						</p>
					</div>

					{error && (
						<div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
							{error}
						</div>
					)}

					<button
						type="submit"
						disabled={isJoining || !displayName.trim()}
						className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl text-lg font-bold hover:from-blue-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
					>
						{isJoining ? 'Joining...' : '🚀 Join Retro'}
					</button>
				</form>

				<div className="mt-8 pt-6 border-t border-gray-200 text-center">
					<p className="text-sm text-gray-500 mb-3">Already have an account?</p>
					<a
						href={`/login?redirect=/retro/${retroId}`}
						className="text-blue-600 hover:text-blue-700 font-semibold"
					>
						Sign in instead
					</a>
				</div>
			</div>
		</div>
	);
}
