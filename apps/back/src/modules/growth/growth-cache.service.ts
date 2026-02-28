import { Injectable, Logger } from '@nestjs/common';

interface InMemoryCacheEntry {
	data: unknown;
	expiresAt: number;
}

/**
 * Growth data cache service using in-memory Map with TTL expiration.
 */
@Injectable()
export class GrowthCacheService {
	private readonly logger = new Logger(GrowthCacheService.name);
	private readonly memoryCache = new Map<string, InMemoryCacheEntry>();

	constructor() {
		this.logger.log('Using in-memory growth cache');
	}

	get<T>(key: string): T | null {
		const entry = this.memoryCache.get(key);
		if (!entry) return null;
		if (Date.now() > entry.expiresAt) {
			this.memoryCache.delete(key);
			return null;
		}
		return entry.data as T;
	}

	set<T>(key: string, data: T, ttlMs: number): void {
		this.memoryCache.set(key, { data, expiresAt: Date.now() + ttlMs });
	}
}
