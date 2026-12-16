CREATE TABLE "access_grants" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"space_id" uuid,
	"route_id" uuid,
	"status" text NOT NULL,
	"polar_ref" text NOT NULL,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "access_grants_kind" CHECK ("access_grants"."kind" in ('route', 'plus')),
	CONSTRAINT "access_grants_status" CHECK ("access_grants"."status" in ('active', 'canceled', 'revoked')),
	CONSTRAINT "access_grants_route" CHECK (("access_grants"."kind" = 'route') = ("access_grants"."route_id" is not null and "access_grants"."space_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "polar_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "access_grants" ADD CONSTRAINT "access_grants_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "access_grants_polar_ref_key" ON "access_grants" USING btree ("polar_ref");--> statement-breakpoint
CREATE INDEX "access_grants_user_id_idx" ON "access_grants" USING btree ("user_id");