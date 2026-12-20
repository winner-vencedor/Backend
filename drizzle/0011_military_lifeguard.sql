ALTER TABLE "members_shipRequest" ADD COLUMN "position" "position" NOT NULL;--> statement-breakpoint
ALTER TABLE "members_shipRequest" ADD COLUMN "preferredFoot" "preferred_foot" NOT NULL;--> statement-breakpoint
ALTER TABLE "members_shipRequest" ADD COLUMN "height" numeric(5, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "members_shipRequest" ADD COLUMN "weight" numeric(5, 2) NOT NULL;