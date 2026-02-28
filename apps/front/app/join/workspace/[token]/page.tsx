'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { Workspace } from '@retro/shared-types';
import { apiClient } from '../../../../lib/api-client';
import { useAuth } from '../../../../contexts/auth-context';
import { Button } from '../../../../components/ui/button';

import Users from 'lucide-react/dist/esm/icons/users';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';
import CheckCircle from 'lucide-react/dist/esm/icons/check-circle';

export default function JoinWorkspacePage() {
	const params = useParams();
	const router = useRouter();
	const token = params.token as string;
	const { user } = useAuth();

	// Anonymous users (with @anonymous.retro email) cannot join workspaces
	const isAnonymousUser = user?.email?.endsWith('@anonymous.retro') ?? false;
	const effectiveUser = isAnonymousUser ? null : user;

	const [workspace, setWorkspace] = useState<Workspace | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isJoining, setIsJoining] = useState(false);
	const [error, setError] = useState('');
	const [joined, setJoined] = useState(false);

	useEffect(() => {
		const loadWorkspace = async () => {
			try {
				const workspaceData = await apiClient.getWorkspaceByInviteToken(token);
				setWorkspace(workspaceData);
			} catch {
				setError('Invalid or expired invite link');
			} finally {
				setIsLoading(false);
			}
		};

		if (token) {
			void loadWorkspace();
		}
	}, [token]);

	const handleJoin = async () => {
		if (!effectiveUser) {
			// Redirect to login with redirect back to this page
			router.push(`/login?redirect=/join/workspace/${token}`);
			return;
		}

		setIsJoining(true);
		setError('');

		try {
			await apiClient.joinWorkspaceByInviteToken(token);
			setJoined(true);
			// Redirect to workspace after a brief delay
			setTimeout(() => {
				router.push(`/workspace/${workspace?.id}`);
			}, 1500);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to join workspace');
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

	if (error && !workspace) {
		return (
			<div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
				<div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
					<div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
						<span className="text-3xl">❌</span>
					</div>
					<h2 className="text-xl font-bold text-gray-900 mb-2">Unable to Join</h2>
					<p className="text-gray-600 mb-6">{error}</p>
					<a
						href="/dashboard"
						className="inline-block px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
					>
						Go to Dashboard
					</a>
				</div>
			</div>
		);
	}

	if (joined) {
		return (
			<div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
				<div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
					<div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
						<CheckCircle className="w-10 h-10 text-green-600" />
					</div>
					<h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome!</h2>
					<p className="text-gray-600 mb-2">
						You&apos;ve successfully joined <strong>{workspace?.name}</strong>
					</p>
					<p className="text-sm text-gray-500">Redirecting to workspace...</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
			<div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
				<div className="text-center mb-8">
					<div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
						<Users className="w-10 h-10 text-white" />
					</div>
					<h1 className="text-2xl font-bold text-gray-900 mb-2">Join Workspace</h1>
					{workspace && <p className="text-lg text-purple-600 font-semibold">{workspace.name}</p>}
				</div>

				<div className="bg-gray-50 rounded-xl p-4 mb-6">
					<p className="text-sm text-gray-600 text-center">
						{effectiveUser ? (
							<>
								You&apos;re signed in as <strong>{effectiveUser.email}</strong>
							</>
						) : (
							'Sign in to join this workspace'
						)}
					</p>
				</div>

				{error && (
					<div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
						{error}
					</div>
				)}

				<Button
					onClick={() => void handleJoin()}
					loading={isJoining}
					fullWidth
					leftIcon={<ArrowRight className="w-5 h-5" />}
				>
					{effectiveUser ? 'Join Workspace' : 'Sign in to Join'}
				</Button>

				{effectiveUser && (
					<div className="mt-6 pt-6 border-t border-gray-200 text-center">
						<p className="text-sm text-gray-500">
							Not <strong>{effectiveUser.email}</strong>?{' '}
							<a
								href={`/login?redirect=/join/workspace/${token}`}
								className="text-blue-600 hover:text-blue-700 font-semibold"
							>
								Switch account
							</a>
						</p>
					</div>
				)}
			</div>
		</div>
	);
}
