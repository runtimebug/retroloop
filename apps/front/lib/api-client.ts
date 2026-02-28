import type {
	User,
	Workspace,
	CreateWorkspaceDto,
	Retrospective,
	CreateRetrospectiveDto,
	Board,
	Card,
	CreateCardDto,
	UpdateCardDto,
	Vote,
	VoteSummary,
	WorkspaceMemberWithUser,
	PaginatedResponse,
	ActionItem,
	CreateActionItemDto,
	UpdateActionItemDto,
	WorkspaceInsights,
	AdminOverview,
	AdminRealtime,
	AdminUser,
	AdminUserDetailFull,
	AdminWorkspace,
	AuditLogEntry,
	GrowthStats,
	EngagementStats,
	AdminUserQuery,
	AdminWorkspaceQuery,
	AuditLogQuery,
	GdprDataExport,
	AnomalyAlert,
	DailyStatsEntry,
	GrowthSignups,
	GrowthActiveUsers,
	GrowthSessions,
	GrowthRetention,
	GrowthFunnel,
	GrowthFeatures,
	GrowthChurn,
	GrowthQueryParams,
} from '@retro/shared-types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface AuthResponse {
	accessToken?: string;
	user: User;
}

export interface ServerCustomTemplate {
	id: string;
	workspaceId: string;
	name: string;
	description: string | null;
	icon: string | null;
	columns: { name: string; color: string; description: string }[];
	createdBy: string;
	createdAt: string;
	updatedAt: string;
}

class ApiClient {
	private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
		const headers: Record<string, string> = {
			'Content-Type': 'application/json',
			...(options.headers as Record<string, string>),
		};

		// Demo sessions store their token in sessionStorage (tab-scoped)
		// to avoid cookie domain-scoping that leaks auth to other tabs
		const demoToken = typeof window !== 'undefined' ? sessionStorage.getItem('demo_token') : null;
		if (demoToken) {
			headers['Authorization'] = `Bearer ${demoToken}`;
		}

		const response = await fetch(`${API_URL}${endpoint}`, {
			...options,
			headers,
			credentials: 'include', // Send cookies with every request
		});

		if (!response.ok) {
			let errorMessage = `HTTP ${response.status}`;
			try {
				const errorData: unknown = await response.json();
				if (typeof errorData === 'object' && errorData !== null && 'message' in errorData) {
					errorMessage = String((errorData as { message: unknown }).message);
				}
			} catch {
				// Failed to parse error, use status code
			}
			throw new Error(errorMessage);
		}

		return response.json() as Promise<T>;
	}

	// Auth endpoints
	async register(
		email: string,
		password: string,
		name: string,
		signupSource?: Record<string, string>,
	): Promise<AuthResponse> {
		return this.request<AuthResponse>('/auth/register', {
			method: 'POST',
			body: JSON.stringify({ email, password, name, ...signupSource }),
		});
	}

	async login(email: string, password: string): Promise<AuthResponse> {
		return this.request<AuthResponse>('/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password }),
		});
	}

	async getProfile(): Promise<User> {
		return this.request<User>('/auth/me');
	}

	async loginAnonymous(displayName: string, retroId: string): Promise<AuthResponse> {
		return this.request<AuthResponse>('/auth/anonymous', {
			method: 'POST',
			body: JSON.stringify({ displayName, retroId }),
		});
	}

	async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
		return this.request<{ success: boolean; message: string }>('/auth/forgot-password', {
			method: 'POST',
			body: JSON.stringify({ email }),
		});
	}

	async resetPassword(token: string, password: string): Promise<AuthResponse> {
		return this.request<AuthResponse>('/auth/reset-password', {
			method: 'POST',
			body: JSON.stringify({ token, password }),
		});
	}

	async logout(): Promise<{ success: boolean }> {
		const result = await this.request<{ success: boolean }>('/auth/logout', {
			method: 'POST',
		});
		// Dispatch event to notify WebSocket context of logout
		if (typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent('auth:tokenChanged', { detail: { token: null } }));
		}
		return result;
	}

	// User endpoints
	async updateUserProfile(userId: string, data: { name?: string }): Promise<User> {
		return this.request<User>(`/users/${userId}/profile`, {
			method: 'PUT',
			body: JSON.stringify(data),
		});
	}

	async getPublicRetroInfo(retroId: string): Promise<Retrospective> {
		return this.request<Retrospective>(`/retros/${retroId}/public`);
	}

	// Workspaces endpoints
	async getWorkspaces(): Promise<PaginatedResponse<Workspace & { retroCount: number }>> {
		return this.request<PaginatedResponse<Workspace & { retroCount: number }>>('/workspaces');
	}

	async getWorkspace(id: string): Promise<Workspace> {
		return this.request<Workspace>(`/workspaces/${id}`);
	}

	async createWorkspace(data: CreateWorkspaceDto): Promise<Workspace> {
		return this.request<Workspace>('/workspaces', {
			method: 'POST',
			body: JSON.stringify(data),
		});
	}

	async updateWorkspace(id: string, data: Partial<CreateWorkspaceDto>): Promise<Workspace> {
		return this.request<Workspace>(`/workspaces/${id}`, {
			method: 'PUT',
			body: JSON.stringify(data),
		});
	}

	async deleteWorkspace(id: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/workspaces/${id}`, {
			method: 'DELETE',
		});
	}

	async getWorkspaceMembers(id: string): Promise<PaginatedResponse<WorkspaceMemberWithUser>> {
		return this.request<PaginatedResponse<WorkspaceMemberWithUser>>(`/workspaces/${id}/members`);
	}

	async addWorkspaceMemberByEmail(
		id: string,
		email: string,
		role?: string,
	): Promise<WorkspaceMemberWithUser> {
		return this.request<WorkspaceMemberWithUser>(`/workspaces/${id}/members/by-email`, {
			method: 'POST',
			body: JSON.stringify({ email, role }),
		});
	}

	async updateWorkspaceVisibility(id: string, isPublic: boolean): Promise<Workspace> {
		return this.request<Workspace>(`/workspaces/${id}/visibility`, {
			method: 'POST',
			body: JSON.stringify({ isPublic }),
		});
	}

	async generateWorkspaceInviteToken(id: string): Promise<Workspace> {
		return this.request<Workspace>(`/workspaces/${id}/invite-token`, {
			method: 'POST',
		});
	}

	async revokeWorkspaceInviteToken(id: string): Promise<Workspace> {
		return this.request<Workspace>(`/workspaces/${id}/invite-token`, {
			method: 'DELETE',
		});
	}

	async getWorkspaceByInviteToken(token: string): Promise<Workspace> {
		return this.request<Workspace>('/workspaces/validate-invite', {
			method: 'POST',
			body: JSON.stringify({ token }),
		});
	}

	async joinWorkspaceByInviteToken(token: string): Promise<WorkspaceMemberWithUser> {
		return this.request<WorkspaceMemberWithUser>('/workspaces/join', {
			method: 'POST',
			body: JSON.stringify({ token }),
		});
	}

	// Custom templates endpoints
	async getWorkspaceTemplates(workspaceId: string): Promise<ServerCustomTemplate[]> {
		return this.request<ServerCustomTemplate[]>(`/workspaces/${workspaceId}/templates`);
	}

	async createWorkspaceTemplate(
		workspaceId: string,
		data: {
			name: string;
			description?: string;
			icon?: string;
			columns: { name: string; color: string; description: string }[];
		},
	): Promise<ServerCustomTemplate> {
		return this.request<ServerCustomTemplate>(`/workspaces/${workspaceId}/templates`, {
			method: 'POST',
			body: JSON.stringify(data),
		});
	}

	async deleteWorkspaceTemplate(workspaceId: string, id: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/workspaces/${workspaceId}/templates/${id}`, {
			method: 'DELETE',
		});
	}

	// Retrospectives endpoints
	async getRetrospectives(workspaceId: string): Promise<PaginatedResponse<Retrospective>> {
		return this.request<PaginatedResponse<Retrospective>>(`/retros?workspaceId=${workspaceId}`);
	}

	async getRetrospective(id: string): Promise<Retrospective> {
		return this.request<Retrospective>(`/retros/${id}`);
	}

	async createRetrospective(data: CreateRetrospectiveDto): Promise<Retrospective> {
		return this.request<Retrospective>('/retros', {
			method: 'POST',
			body: JSON.stringify(data),
		});
	}

	async updateRetrospective(
		id: string,
		data: Partial<{
			title: string;
			maxCardsPerUser: number;
			maxVotesPerUser: number;
			maxVotesPerCard: number;
			isPublic: boolean;
			allowParticipantTimers: boolean;
		}>,
	): Promise<Retrospective> {
		return this.request<Retrospective>(`/retros/${id}`, {
			method: 'PATCH',
			body: JSON.stringify(data),
		});
	}

	async startTimer(id: string): Promise<Retrospective> {
		return this.request<Retrospective>(`/retros/${id}/timer/start`, {
			method: 'POST',
		});
	}

	async stopTimer(id: string): Promise<Retrospective> {
		return this.request<Retrospective>(`/retros/${id}/timer/stop`, {
			method: 'POST',
		});
	}

	async deleteRetrospective(id: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/retros/${id}`, {
			method: 'DELETE',
		});
	}

	async completeRetrospective(id: string): Promise<Retrospective> {
		return this.request<Retrospective>(`/retros/${id}/complete`, {
			method: 'POST',
		});
	}

	// Boards endpoints
	async getBoard(retroId: string): Promise<Board> {
		return this.request<Board>(`/boards/retro/${retroId}`);
	}

	async updateColumnTitle(retroId: string, columnId: string, title: string): Promise<Board> {
		return this.request<Board>(`/boards/retro/${retroId}/columns/${columnId}/title`, {
			method: 'PATCH',
			body: JSON.stringify({ title }),
		});
	}

	async deleteColumn(retroId: string, columnId: string): Promise<Board> {
		return this.request<Board>(`/boards/retro/${retroId}/columns/${columnId}`, {
			method: 'DELETE',
		});
	}

	async addColumn(retroId: string, title: string): Promise<Board> {
		return this.request<Board>(`/boards/retro/${retroId}/columns`, {
			method: 'POST',
			body: JSON.stringify({ title }),
		});
	}

	// Cards endpoints
	async getCards(retroId: string): Promise<Card[]> {
		const result = await this.request<PaginatedResponse<Card>>(`/cards?retroId=${retroId}`);
		return result.data;
	}

	async getCard(id: string): Promise<Card> {
		return this.request<Card>(`/cards/${id}`);
	}

	async createCard(data: CreateCardDto): Promise<Card> {
		return this.request<Card>('/cards', {
			method: 'POST',
			body: JSON.stringify(data),
		});
	}

	async updateCard(id: string, data: UpdateCardDto): Promise<Card> {
		return this.request<Card>(`/cards/${id}`, {
			method: 'PUT',
			body: JSON.stringify(data),
		});
	}

	async moveCard(id: string, columnId: string, order: number): Promise<Card> {
		return this.request<Card>(`/cards/${id}/move`, {
			method: 'PUT',
			body: JSON.stringify({ columnId, order }),
		});
	}

	async deleteCard(id: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/cards/${id}`, {
			method: 'DELETE',
		});
	}

	// Voting endpoints
	async getVoteSummary(retroId: string): Promise<VoteSummary[]> {
		return this.request<VoteSummary[]>(`/votes/summary?retroId=${retroId}`);
	}

	async getMyVotes(retroId: string): Promise<Vote[]> {
		return this.request<Vote[]>(`/votes/me?retroId=${retroId}`);
	}

	async addVote(cardId: string, retroId: string): Promise<Vote> {
		return this.request<Vote>(`/votes/${cardId}?retroId=${retroId}`, {
			method: 'POST',
		});
	}

	async removeVote(cardId: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/votes/${cardId}`, {
			method: 'DELETE',
		});
	}

	// Action Items endpoints
	async getActionItems(params: {
		retrospectiveId?: string;
		workspaceId?: string;
		status?: string;
		page?: number;
		limit?: number;
	}): Promise<ActionItem[] | PaginatedResponse<ActionItem>> {
		const searchParams = new URLSearchParams();
		if (params.retrospectiveId) searchParams.set('retrospectiveId', params.retrospectiveId);
		if (params.workspaceId) searchParams.set('workspaceId', params.workspaceId);
		if (params.status) searchParams.set('status', params.status);
		if (params.page) searchParams.set('page', String(params.page));
		if (params.limit) searchParams.set('limit', String(params.limit));
		return this.request<ActionItem[] | PaginatedResponse<ActionItem>>(
			`/action-items?${searchParams.toString()}`,
		);
	}

	async createActionItem(data: CreateActionItemDto): Promise<ActionItem> {
		return this.request<ActionItem>('/action-items', {
			method: 'POST',
			body: JSON.stringify(data),
		});
	}

	async updateActionItem(id: string, data: UpdateActionItemDto): Promise<ActionItem> {
		return this.request<ActionItem>(`/action-items/${id}`, {
			method: 'PATCH',
			body: JSON.stringify(data),
		});
	}

	async deleteActionItem(id: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/action-items/${id}`, {
			method: 'DELETE',
		});
	}

	// Insights endpoints
	async getWorkspaceInsights(
		workspaceId: string,
		params?: { startDate?: string; endDate?: string; limit?: number },
	): Promise<WorkspaceInsights> {
		const searchParams = new URLSearchParams();
		if (params?.startDate) searchParams.set('startDate', params.startDate);
		if (params?.endDate) searchParams.set('endDate', params.endDate);
		if (params?.limit) searchParams.set('limit', String(params.limit));
		return this.request<WorkspaceInsights>(
			`/workspaces/${workspaceId}/insights?${searchParams.toString()}`,
		);
	}

	// ===== Admin Endpoints =====

	async getAdminOverview(): Promise<AdminOverview> {
		return this.request<AdminOverview>('/admin/stats/overview');
	}

	async getAdminRealtime(): Promise<AdminRealtime> {
		return this.request<AdminRealtime>('/admin/stats/realtime');
	}

	async getAdminGrowth(days?: number): Promise<GrowthStats> {
		const qs = days ? `?days=${days}` : '';
		return this.request<GrowthStats>(`/admin/stats/users/growth${qs}`);
	}

	async getAdminEngagement(params?: {
		startDate?: string;
		endDate?: string;
	}): Promise<EngagementStats> {
		const searchParams = new URLSearchParams();
		if (params?.startDate) searchParams.set('startDate', params.startDate);
		if (params?.endDate) searchParams.set('endDate', params.endDate);
		const qs = searchParams.toString();
		return this.request<EngagementStats>(`/admin/stats/engagement${qs ? `?${qs}` : ''}`);
	}

	async getAdminUsers(params?: AdminUserQuery): Promise<PaginatedResponse<AdminUser>> {
		const searchParams = new URLSearchParams();
		if (params?.page) searchParams.set('page', String(params.page));
		if (params?.limit) searchParams.set('limit', String(params.limit));
		if (params?.search) searchParams.set('search', params.search);
		if (params?.status && params.status !== 'all') searchParams.set('status', params.status);
		if (params?.role && params.role !== 'all') searchParams.set('role', params.role);
		if (params?.sort) searchParams.set('sort', params.sort);
		if (params?.order) searchParams.set('order', params.order);
		const qs = searchParams.toString();
		return this.request<PaginatedResponse<AdminUser>>(`/admin/users${qs ? `?${qs}` : ''}`);
	}

	async getAdminUserDetail(id: string): Promise<AdminUserDetailFull> {
		return this.request<AdminUserDetailFull>(`/admin/users/${id}`);
	}

	async suspendUser(id: string, reason: string): Promise<void> {
		await this.request(`/admin/users/${id}/suspend`, {
			method: 'POST',
			body: JSON.stringify({ reason }),
		});
	}

	async unsuspendUser(id: string): Promise<void> {
		await this.request(`/admin/users/${id}/unsuspend`, { method: 'POST' });
	}

	async adminDeleteUser(id: string): Promise<void> {
		await this.request(`/admin/users/${id}`, { method: 'DELETE' });
	}

	async toggleUserAdmin(id: string): Promise<void> {
		await this.request(`/admin/users/${id}/toggle-admin`, { method: 'POST' });
	}

	async getAdminWorkspaces(
		params?: AdminWorkspaceQuery,
	): Promise<PaginatedResponse<AdminWorkspace>> {
		const searchParams = new URLSearchParams();
		if (params?.page) searchParams.set('page', String(params.page));
		if (params?.limit) searchParams.set('limit', String(params.limit));
		if (params?.search) searchParams.set('search', params.search);
		if (params?.sort) searchParams.set('sort', params.sort);
		if (params?.order) searchParams.set('order', params.order);
		const qs = searchParams.toString();
		return this.request<PaginatedResponse<AdminWorkspace>>(
			`/admin/workspaces${qs ? `?${qs}` : ''}`,
		);
	}

	async getAdminAuditLogs(params?: AuditLogQuery): Promise<PaginatedResponse<AuditLogEntry>> {
		const searchParams = new URLSearchParams();
		if (params?.page) searchParams.set('page', String(params.page));
		if (params?.limit) searchParams.set('limit', String(params.limit));
		if (params?.action) searchParams.set('action', params.action);
		if (params?.actorId) searchParams.set('actorId', params.actorId);
		if (params?.startDate) searchParams.set('startDate', params.startDate);
		if (params?.endDate) searchParams.set('endDate', params.endDate);
		const qs = searchParams.toString();
		return this.request<PaginatedResponse<AuditLogEntry>>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
	}

	// User self-service endpoints
	async changePassword(
		userId: string,
		currentPassword: string,
		newPassword: string,
	): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/users/${userId}/password`, {
			method: 'PUT',
			body: JSON.stringify({ currentPassword, newPassword }),
		});
	}

	async deleteAccount(userId: string, password: string): Promise<{ success: boolean }> {
		return this.request<{ success: boolean }>(`/users/${userId}`, {
			method: 'DELETE',
			body: JSON.stringify({ password }),
		});
	}

	// ===== Admin Phase 3 Endpoints =====

	async getAdminAnomalies(): Promise<AnomalyAlert[]> {
		return this.request<AnomalyAlert[]>('/admin/stats/anomalies');
	}

	async getAdminDailyStats(days?: number): Promise<DailyStatsEntry[]> {
		const qs = days ? `?days=${days}` : '';
		return this.request<DailyStatsEntry[]>(`/admin/stats/daily${qs}`);
	}

	async triggerDailyAggregation(date?: string): Promise<{ success: boolean }> {
		const qs = date ? `?date=${date}` : '';
		return this.request<{ success: boolean }>(`/admin/stats/aggregate${qs}`, { method: 'POST' });
	}

	async cleanupEvents(days?: number): Promise<{ success: boolean; deletedCount: number }> {
		const qs = days ? `?days=${days}` : '';
		return this.request<{ success: boolean; deletedCount: number }>(
			`/admin/maintenance/cleanup-events${qs}`,
			{ method: 'POST' },
		);
	}

	async getAdminUserExport(id: string): Promise<GdprDataExport> {
		return this.request<GdprDataExport>(`/admin/users/${id}/export`);
	}

	// ===== Admin Maintenance Mode =====

	async getMaintenanceStatus(): Promise<{
		enabled: boolean;
		message: string;
		enabledAt: string | null;
		enabledBy: string | null;
	}> {
		return this.request('/admin/maintenance/status');
	}

	async toggleMaintenanceMode(
		enabled: boolean,
		message?: string,
	): Promise<{ success: boolean; enabled: boolean; message: string }> {
		return this.request('/admin/maintenance/toggle', {
			method: 'POST',
			body: JSON.stringify({ enabled, message }),
		});
	}

	// ===== User Self-Service GDPR Export =====

	async exportMyData(userId: string): Promise<GdprDataExport> {
		return this.request<GdprDataExport>(`/users/${userId}/export`);
	}

	// ===== Growth Analytics Endpoints =====

	private buildGrowthQs(params?: GrowthQueryParams): string {
		if (!params) return '';
		const sp = new URLSearchParams();
		if (params.period) sp.set('period', params.period);
		if (params.granularity) sp.set('granularity', params.granularity);
		if (params.startDate) sp.set('startDate', params.startDate);
		if (params.endDate) sp.set('endDate', params.endDate);
		const qs = sp.toString();
		return qs ? `?${qs}` : '';
	}

	async getGrowthSignups(params?: GrowthQueryParams): Promise<GrowthSignups> {
		return this.request<GrowthSignups>(`/admin/growth/signups${this.buildGrowthQs(params)}`);
	}

	async getGrowthActiveUsers(params?: GrowthQueryParams): Promise<GrowthActiveUsers> {
		return this.request<GrowthActiveUsers>(
			`/admin/growth/active-users${this.buildGrowthQs(params)}`,
		);
	}

	async getGrowthSessions(params?: GrowthQueryParams): Promise<GrowthSessions> {
		return this.request<GrowthSessions>(`/admin/growth/sessions${this.buildGrowthQs(params)}`);
	}

	async getGrowthRetention(params?: GrowthQueryParams): Promise<GrowthRetention> {
		return this.request<GrowthRetention>(`/admin/growth/retention${this.buildGrowthQs(params)}`);
	}

	async getGrowthFeatures(params?: GrowthQueryParams): Promise<GrowthFeatures> {
		return this.request<GrowthFeatures>(`/admin/growth/features${this.buildGrowthQs(params)}`);
	}

	async getGrowthFunnel(params?: GrowthQueryParams): Promise<GrowthFunnel> {
		return this.request<GrowthFunnel>(`/admin/growth/funnel${this.buildGrowthQs(params)}`);
	}

	async getGrowthChurn(params?: GrowthQueryParams): Promise<GrowthChurn> {
		return this.request<GrowthChurn>(`/admin/growth/churn${this.buildGrowthQs(params)}`);
	}

	async getGrowthAlerts(): Promise<AnomalyAlert[]> {
		return this.request<AnomalyAlert[]>('/admin/growth/alerts');
	}

	// Demo endpoint
	async createDemoRetro(): Promise<{ id: string; accessToken: string }> {
		return this.request<{ id: string; accessToken: string }>('/retros/demo', {
			method: 'POST',
		});
	}

	// Export endpoints
	async exportMarkdown(retroId: string): Promise<Blob> {
		const response = await fetch(`${API_URL}/retros/${retroId}/export/markdown`, {
			method: 'GET',
			credentials: 'include',
		});

		if (!response.ok) {
			let errorMessage = `HTTP ${response.status}`;
			try {
				const errorData: unknown = await response.json();
				if (typeof errorData === 'object' && errorData !== null && 'message' in errorData) {
					errorMessage = String((errorData as { message: unknown }).message);
				}
			} catch {
				// Failed to parse error, use status code
			}
			throw new Error(errorMessage);
		}

		return response.blob();
	}
}

export const apiClient = new ApiClient();
