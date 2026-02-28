import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { User, CreateUserDto } from '@retro/shared-types';
import { UsersRepository, UserWithPassword } from '../../repositories/users.repository';

@Injectable()
export class UsersService {
	constructor(private usersRepository: UsersRepository) {}

	async findById(id: string): Promise<User | null> {
		const user = await this.usersRepository.findById(id);
		return user ? this.toPublicUser(user) : null;
	}

	async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
		return this.usersRepository.findByEmail(email);
	}

	async findByEmail(email: string): Promise<User | null> {
		const user = await this.usersRepository.findByEmail(email);
		return user ? this.toPublicUser(user) : null;
	}

	async create(dto: CreateUserDto): Promise<User> {
		const passwordHash = await bcrypt.hash(dto.password, 10);
		const user = await this.usersRepository.create({
			email: dto.email,
			name: dto.name,
			passwordHash,
			avatarUrl: undefined,
		});
		return this.toPublicUser(user);
	}

	async findByGoogleId(googleId: string): Promise<UserWithPassword | null> {
		return this.usersRepository.findByGoogleId(googleId);
	}

	async createFromGoogle(profile: {
		googleId: string;
		email: string;
		name: string;
		avatarUrl?: string;
	}): Promise<User> {
		const user = await this.usersRepository.create({
			email: profile.email,
			name: profile.name,
			passwordHash: null,
			avatarUrl: profile.avatarUrl,
			googleId: profile.googleId,
			isEmailVerified: true, // Google has already verified the email
		});
		return this.toPublicUser(user);
	}

	async createAnonymous(displayName: string): Promise<User> {
		const anonymousId = `anon_${Date.now()}_${Math.random().toString(36).substring(7)}`;
		const user = await this.usersRepository.create({
			email: `${anonymousId}@anonymous.retro`,
			name: displayName,
			passwordHash: '',
			avatarUrl: undefined,
			isAnonymous: true,
		});
		return this.toPublicUser(user);
	}

	toPublicUser(user: UserWithPassword): User {
		return this.usersRepository.toPublicUser(user);
	}
}
