ALTER TABLE "retrospectives" ADD COLUMN "is_demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "retrospectives_is_demo_idx" ON "retrospectives" USING btree ("is_demo");