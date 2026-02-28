import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { eq } from 'drizzle-orm';
import * as schema from '../schema';

async function promoteAdmin() {
	const email = process.argv[2];

	if (!email) {
		console.error('Usage: npx ts-node src/database/seed/promote-admin.ts <email>');
		console.error('Example: npx ts-node src/database/seed/promote-admin.ts admin@example.com');
		process.exit(1);
	}

	const connectionString = `postgresql://${process.env.POSTGRES_USER || 'retro'}:${process.env.POSTGRES_PASSWORD || 'retro'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5432'}/${process.env.POSTGRES_DB || 'retro'}`;
	const pool = new Pool({ connectionString });

	const db = drizzle(pool, { schema });

	try {
		const user = await db.query.users.findFirst({
			where: (users, { eq }) => eq(users.email, email),
		});

		if (!user) {
			console.error(`User with email "${email}" not found`);
			process.exit(1);
		}

		if (user.isSystemAdmin) {
			console.log(`User "${user.name}" (${user.email}) is already a system admin`);
			process.exit(0);
		}

		await db
			.update(schema.users)
			.set({ isSystemAdmin: true, updatedAt: new Date() })
			.where(eq(schema.users.id, user.id));

		console.log(`Promoted "${user.name}" (${user.email}) to system admin`);
	} catch (error) {
		console.error('Failed to promote admin:', error);
		throw error;
	} finally {
		await pool.end();
	}
}

promoteAdmin()
	.then(() => process.exit(0))
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});
