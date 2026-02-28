-- RetroLoop initial schema
-- Generated from Drizzle ORM schema definitions

CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"password_hash" text,
	"avatar_url" text,
	"is_anonymous" boolean DEFAULT false,
	"google_id" text,
	"reset_token" text,
	"reset_token_expires_at" timestamp with time zone,
	"is_email_verified" boolean DEFAULT false NOT NULL,
	"verification_token" text,
	"verification_token_expires_at" timestamp with time zone,
	"is_system_admin" boolean DEFAULT false NOT NULL,
	"is_suspended" boolean DEFAULT false NOT NULL,
	"suspended_at" timestamp with time zone,
	"suspended_reason" text,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"owner_id" uuid NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"invite_token" varchar(255),
	"invite_token_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_members" (
	"user_id" uuid NOT NULL,
	"workspace_id" uuid NOT NULL,
	"role" varchar(50) DEFAULT 'participant' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workspace_members_user_id_workspace_id_pk" PRIMARY KEY("user_id","workspace_id")
);
--> statement-breakpoint
CREATE TABLE "retrospectives" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"workspace_id" uuid NOT NULL,
	"facilitator_id" uuid NOT NULL,
	"max_cards_per_user" integer DEFAULT 0 NOT NULL,
	"max_votes_per_user" integer DEFAULT 0 NOT NULL,
	"max_votes_per_card" integer DEFAULT 1 NOT NULL,
	"timer_duration" integer DEFAULT 0 NOT NULL,
	"timer_end_at" timestamp with time zone,
	"timer_paused_remaining" integer,
	"is_public" boolean DEFAULT false NOT NULL,
	"allow_participant_timers" boolean DEFAULT false NOT NULL,
	"enable_reactions" boolean DEFAULT true NOT NULL,
	"is_blind_voting" boolean DEFAULT false NOT NULL,
	"enable_search_filter" boolean DEFAULT true NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "boards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"retrospective_id" uuid NOT NULL,
	"columns" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content" text NOT NULL,
	"author_id" uuid NOT NULL,
	"retrospective_id" uuid NOT NULL,
	"column_id" varchar(100) NOT NULL,
	"type" varchar(50) DEFAULT '' NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"group_id" uuid,
	"published" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"retrospective_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"retrospective_id" uuid NOT NULL,
	"emoji" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "action_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content" text NOT NULL,
	"card_id" uuid,
	"assignee_id" uuid,
	"retrospective_id" uuid NOT NULL,
	"workspace_id" uuid NOT NULL,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"due_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "custom_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"icon" text,
	"columns" jsonb NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"event_type" varchar(50) NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" varchar(100) NOT NULL,
	"target_type" varchar(50) NOT NULL,
	"target_id" uuid,
	"metadata" jsonb,
	"ip_address" varchar(45),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_stats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"new_users" integer DEFAULT 0 NOT NULL,
	"active_users" integer DEFAULT 0 NOT NULL,
	"retros_created" integer DEFAULT 0 NOT NULL,
	"cards_created" integer DEFAULT 0 NOT NULL,
	"votes_created" integer DEFAULT 0 NOT NULL,
	"reactions_created" integer DEFAULT 0 NOT NULL,
	"action_items_created" integer DEFAULT 0 NOT NULL,
	"action_items_completed" integer DEFAULT 0 NOT NULL,
	"retros_completed" integer DEFAULT 0 NOT NULL,
	"workspaces_created" integer DEFAULT 0 NOT NULL,
	"avg_session_duration_seconds" integer DEFAULT 0,
	"signup_count_email" integer DEFAULT 0 NOT NULL,
	"signup_count_google" integer DEFAULT 0 NOT NULL,
	"returning_users" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_stats_date_unique" UNIQUE("date")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"duration_seconds" integer,
	"ip_address" varchar(45),
	"user_agent" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weekly_stats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"week_start" date NOT NULL,
	"new_users" integer DEFAULT 0 NOT NULL,
	"active_users" integer DEFAULT 0 NOT NULL,
	"returning_users" integer DEFAULT 0 NOT NULL,
	"retros_created" integer DEFAULT 0 NOT NULL,
	"retros_completed" integer DEFAULT 0 NOT NULL,
	"cards_created" integer DEFAULT 0 NOT NULL,
	"votes_created" integer DEFAULT 0 NOT NULL,
	"avg_session_duration_seconds" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weekly_stats_week_start_unique" UNIQUE("week_start")
);
--> statement-breakpoint
-- Foreign keys
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "workspace_members" ADD CONSTRAINT "workspace_members_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "retrospectives" ADD CONSTRAINT "retrospectives_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "retrospectives" ADD CONSTRAINT "retrospectives_facilitator_id_users_id_fk" FOREIGN KEY ("facilitator_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "boards" ADD CONSTRAINT "boards_retrospective_id_retrospectives_id_fk" FOREIGN KEY ("retrospective_id") REFERENCES "public"."retrospectives"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_retrospective_id_retrospectives_id_fk" FOREIGN KEY ("retrospective_id") REFERENCES "public"."retrospectives"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_retrospective_id_retrospectives_id_fk" FOREIGN KEY ("retrospective_id") REFERENCES "public"."retrospectives"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_retrospective_id_retrospectives_id_fk" FOREIGN KEY ("retrospective_id") REFERENCES "public"."retrospectives"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_retrospective_id_retrospectives_id_fk" FOREIGN KEY ("retrospective_id") REFERENCES "public"."retrospectives"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "custom_templates" ADD CONSTRAINT "custom_templates_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "custom_templates" ADD CONSTRAINT "custom_templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "user_events" ADD CONSTRAINT "user_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Indexes
CREATE INDEX "workspaces_owner_id_idx" ON "workspaces" USING btree ("owner_id");
--> statement-breakpoint
CREATE INDEX "workspaces_invite_token_idx" ON "workspaces" USING btree ("invite_token");
--> statement-breakpoint
CREATE INDEX "retrospectives_workspace_id_idx" ON "retrospectives" USING btree ("workspace_id");
--> statement-breakpoint
CREATE INDEX "cards_retrospective_id_idx" ON "cards" USING btree ("retrospective_id");
--> statement-breakpoint
CREATE INDEX "cards_author_id_idx" ON "cards" USING btree ("author_id");
--> statement-breakpoint
CREATE INDEX "cards_column_id_idx" ON "cards" USING btree ("column_id");
--> statement-breakpoint
CREATE INDEX "votes_card_id_idx" ON "votes" USING btree ("card_id");
--> statement-breakpoint
CREATE INDEX "votes_retrospective_id_idx" ON "votes" USING btree ("retrospective_id");
--> statement-breakpoint
CREATE INDEX "votes_user_id_retrospective_id_idx" ON "votes" USING btree ("user_id", "retrospective_id");
--> statement-breakpoint
CREATE INDEX "reactions_card_id_idx" ON "reactions" USING btree ("card_id");
--> statement-breakpoint
CREATE INDEX "reactions_retrospective_id_idx" ON "reactions" USING btree ("retrospective_id");
--> statement-breakpoint
CREATE INDEX "reactions_user_id_idx" ON "reactions" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "action_items_retrospective_id_idx" ON "action_items" USING btree ("retrospective_id");
--> statement-breakpoint
CREATE INDEX "action_items_workspace_id_idx" ON "action_items" USING btree ("workspace_id");
--> statement-breakpoint
CREATE INDEX "action_items_assignee_id_idx" ON "action_items" USING btree ("assignee_id");
--> statement-breakpoint
CREATE INDEX "action_items_status_idx" ON "action_items" USING btree ("status");
--> statement-breakpoint
CREATE INDEX "custom_templates_workspace_id_idx" ON "custom_templates" USING btree ("workspace_id");
--> statement-breakpoint
CREATE INDEX "custom_templates_created_by_idx" ON "custom_templates" USING btree ("created_by");
--> statement-breakpoint
CREATE INDEX "idx_user_events_user_id" ON "user_events" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "idx_user_events_type" ON "user_events" USING btree ("event_type");
--> statement-breakpoint
CREATE INDEX "idx_user_events_created_at" ON "user_events" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX "idx_user_events_type_created" ON "user_events" USING btree ("event_type", "created_at");
--> statement-breakpoint
CREATE INDEX "idx_audit_logs_actor" ON "audit_logs" USING btree ("actor_id");
--> statement-breakpoint
CREATE INDEX "idx_audit_logs_action" ON "audit_logs" USING btree ("action");
--> statement-breakpoint
CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX "idx_audit_logs_target" ON "audit_logs" USING btree ("target_type", "target_id");
--> statement-breakpoint
CREATE INDEX "idx_daily_stats_date" ON "daily_stats" USING btree ("date");
--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "sessions" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "idx_sessions_started_at" ON "sessions" USING btree ("started_at");
--> statement-breakpoint
CREATE INDEX "idx_sessions_active" ON "sessions" USING btree ("is_active");
--> statement-breakpoint
CREATE INDEX "idx_weekly_stats_week" ON "weekly_stats" USING btree ("week_start");
--> statement-breakpoint
-- Materialized view for retention cohort analysis
CREATE MATERIALIZED VIEW IF NOT EXISTS retention_cohorts AS
SELECT
	date_trunc('week', u.created_at)::date AS cohort_week,
	count(DISTINCT u.id)::int AS cohort_size,
	count(DISTINCT CASE
		WHEN EXISTS (
			SELECT 1 FROM user_events ue
			WHERE ue.user_id = u.id
			AND ue.created_at >= u.created_at + interval '1 day'
			AND ue.created_at < u.created_at + interval '2 days'
		) THEN u.id
	END)::int AS retained_day_1,
	count(DISTINCT CASE
		WHEN EXISTS (
			SELECT 1 FROM user_events ue
			WHERE ue.user_id = u.id
			AND ue.created_at >= u.created_at + interval '7 days'
			AND ue.created_at < u.created_at + interval '8 days'
		) THEN u.id
	END)::int AS retained_day_7,
	count(DISTINCT CASE
		WHEN EXISTS (
			SELECT 1 FROM user_events ue
			WHERE ue.user_id = u.id
			AND ue.created_at >= u.created_at + interval '30 days'
			AND ue.created_at < u.created_at + interval '31 days'
		) THEN u.id
	END)::int AS retained_day_30
FROM users u
WHERE u.is_anonymous = false
GROUP BY date_trunc('week', u.created_at)::date;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS idx_retention_cohorts_week ON retention_cohorts (cohort_week);
