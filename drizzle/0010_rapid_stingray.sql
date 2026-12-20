CREATE TYPE "public"."preferred_foot" AS ENUM('LEFT', 'RIGHT', 'BOTH');--> statement-breakpoint
ALTER TABLE "player_profile" ADD COLUMN "weight" numeric NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profile" ADD COLUMN "height" numeric NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profile" ADD COLUMN "preferred_foot" "preferred_foot" NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profile" DROP COLUMN "weighr";--> statement-breakpoint
ALTER TABLE "player_profile" DROP COLUMN "heigth";--> statement-breakpoint
DROP TYPE "public"."preferrer_foot";