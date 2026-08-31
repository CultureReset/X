CREATE TABLE "catalog_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"homepage" text,
	"submitted_by" uuid NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"verification_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_entries_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "catalog_runtime_targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL,
	"runtime" text NOT NULL,
	"source_type" text NOT NULL,
	"source_url" text NOT NULL,
	"source_ref" text,
	"notes" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog_entries" ADD CONSTRAINT "catalog_entries_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_runtime_targets" ADD CONSTRAINT "catalog_runtime_targets_entry_id_catalog_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."catalog_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_runtime_targets_entry_runtime_idx" ON "catalog_runtime_targets" USING btree ("entry_id","runtime");