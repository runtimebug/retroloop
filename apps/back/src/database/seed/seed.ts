import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';
import * as schema from '../schema';

const SEED_DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'ChangeMe!Demo1';
const SEED_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!Admin1';

const SAMPLE_DATA = {
	users: [
		{
			email: 'demo@example.com',
			name: 'Demo User',
			password: SEED_DEMO_PASSWORD,
		},
		{
			email: 'admin@example.com',
			name: 'Admin User',
			password: SEED_ADMIN_PASSWORD,
		},
	],
	workspaces: [
		{
			name: 'Engineering Team',
			description: 'Sprint retrospectives for the engineering team',
		},
		{
			name: 'Product Team',
			description: 'Product planning and retrospectives',
		},
	],
};

async function seed() {
	console.log('🌱 Starting database seed...');

	const connectionString = `postgresql://${process.env.POSTGRES_USER || 'retro'}:${process.env.POSTGRES_PASSWORD || 'retro'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5432'}/${process.env.POSTGRES_DB || 'retro'}`;
	const pool = new Pool({ connectionString });

	const db = drizzle(pool, { schema });

	try {
		// Create users
		console.log('👤 Creating users...');
		const createdUsers = [];
		for (const userData of SAMPLE_DATA.users) {
			const existing = await db.query.users.findFirst({
				where: (users, { eq }) => eq(users.email, userData.email),
			});

			if (existing) {
				console.log(`  User ${userData.email} already exists, skipping...`);
				createdUsers.push(existing);
				continue;
			}

			const passwordHash = await bcrypt.hash(userData.password, 10);
			const [user] = await db
				.insert(schema.users)
				.values({
					email: userData.email,
					name: userData.name,
					passwordHash,
				})
				.returning();

			createdUsers.push(user);
			console.log(`  Created user: ${user.name} (${user.email})`);
		}

		const demoUser = createdUsers[0];

		// Create workspaces
		console.log('🏢 Creating workspaces...');
		const createdWorkspaces = [];
		for (const workspaceData of SAMPLE_DATA.workspaces) {
			const existing = await db.query.workspaces.findFirst({
				where: (workspaces, { eq }) => eq(workspaces.name, workspaceData.name),
			});

			if (existing) {
				console.log(`  Workspace ${workspaceData.name} already exists, skipping...`);
				createdWorkspaces.push(existing);
				continue;
			}

			const [workspace] = await db
				.insert(schema.workspaces)
				.values({
					name: workspaceData.name,
					description: workspaceData.description,
					ownerId: demoUser.id,
					isPublic: false,
				})
				.returning();

			createdWorkspaces.push(workspace);
			console.log(`  Created workspace: ${workspace.name}`);

			// Add owner as facilitator
			await db.insert(schema.workspaceMembers).values({
				userId: demoUser.id,
				workspaceId: workspace.id,
				role: 'facilitator',
				joinedAt: new Date(),
			});

			// Create a sample retrospective
			console.log(`  📋 Creating sample retrospective for ${workspace.name}...`);
			const [retro] = await db
				.insert(schema.retrospectives)
				.values({
					title: `Sprint ${Math.floor(Math.random() * 10) + 1} Retrospective`,
					description: 'What went well? What could be improved?',
					workspaceId: workspace.id,
					facilitatorId: demoUser.id,
					maxCardsPerUser: 5,
					maxVotesPerUser: 5,
					maxVotesPerCard: 1,
					timerDuration: 300,
					isPublic: false,
					allowParticipantTimers: false,
					isCompleted: false,
				})
				.returning();

			console.log(`    Created retrospective: ${retro.title}`);

			// Create default board with columns
			console.log(`    📊 Creating board with columns...`);
			const columns = [
				{
					id: crypto.randomUUID(),
					type: 'positive',
					title: 'What went well?',
					description: 'Things that went well this sprint',
					color: '#22c55e',
					order: 0,
				},
				{
					id: crypto.randomUUID(),
					type: 'improvement',
					title: 'What could be improved?',
					description: 'Things we can do better',
					color: '#f59e0b',
					order: 1,
				},
				{
					id: crypto.randomUUID(),
					type: 'action',
					title: 'Action items',
					description: 'Action items for next sprint',
					color: '#3b82f6',
					order: 2,
				},
			];

			await db
				.insert(schema.boards)
				.values({
					retrospectiveId: retro.id,
					columns,
				})
				.returning();

			console.log(`      Created board with ${columns.length} columns`);

			// Add sample cards to first column
			const firstColumnId = columns[0].id;
			const sampleCards = [
				'Great teamwork on the new feature!',
				'Sprint planning was efficient',
				'Good communication in standups',
			];

			for (let i = 0; i < sampleCards.length; i++) {
				await db.insert(schema.cards).values({
					content: sampleCards[i],
					authorId: demoUser.id,
					retrospectiveId: retro.id,
					columnId: firstColumnId,
					type: 'positive',
					order: i,
					published: true,
				});
			}
			console.log(`      Added ${sampleCards.length} sample cards`);
		}

		console.log('\n✅ Database seed completed successfully!');
		console.log(
			'\n📧 Sample users created. Set SEED_DEMO_PASSWORD and SEED_ADMIN_PASSWORD env vars to customize passwords.',
		);
	} catch (error) {
		console.error('❌ Seed failed:', error);
		throw error;
	} finally {
		await pool.end();
	}
}

// Run seed if this file is executed directly
if (require.main === module) {
	seed()
		.then(() => process.exit(0))
		.catch((error) => {
			console.error(error);
			process.exit(1);
		});
}

export { seed };
