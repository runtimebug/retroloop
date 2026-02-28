import { Global, Module } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { WorkspacesRepository } from './workspaces.repository';
import { WorkspaceMembersRepository } from './workspace-members.repository';
import { RetrospectivesRepository } from './retrospectives.repository';
import { BoardsRepository } from './boards.repository';
import { CardsRepository } from './cards.repository';
import { VotesRepository } from './votes.repository';
import { ReactionsRepository } from './reactions.repository';
import { ActionItemsRepository } from './action-items.repository';
import { CustomTemplatesRepository } from './custom-templates.repository';

const repositories = [
	UsersRepository,
	WorkspacesRepository,
	WorkspaceMembersRepository,
	RetrospectivesRepository,
	BoardsRepository,
	CardsRepository,
	VotesRepository,
	ReactionsRepository,
	ActionItemsRepository,
	CustomTemplatesRepository,
];

@Global()
@Module({
	providers: repositories,
	exports: repositories,
})
export class RepositoriesModule {}
