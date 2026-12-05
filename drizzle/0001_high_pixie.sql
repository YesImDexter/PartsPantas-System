DROP INDEX "categories_name_unique";--> statement-breakpoint
DROP INDEX "shops_join_code_unique";--> statement-breakpoint
ALTER TABLE `messages` ALTER COLUMN "created_at" TO "created_at" integer NOT NULL DEFAULT CURRENT_TIMESTAMP;--> statement-breakpoint
CREATE UNIQUE INDEX `categories_name_unique` ON `categories` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `shops_join_code_unique` ON `shops` (`join_code`);--> statement-breakpoint
ALTER TABLE `quotes` ALTER COLUMN "created_at" TO "created_at" integer NOT NULL DEFAULT CURRENT_TIMESTAMP;--> statement-breakpoint
ALTER TABLE `request_shops` ALTER COLUMN "created_at" TO "created_at" integer NOT NULL DEFAULT CURRENT_TIMESTAMP;--> statement-breakpoint
ALTER TABLE `requests` ALTER COLUMN "created_at" TO "created_at" integer NOT NULL DEFAULT CURRENT_TIMESTAMP;--> statement-breakpoint
ALTER TABLE `shops` ALTER COLUMN "created_at" TO "created_at" integer NOT NULL DEFAULT CURRENT_TIMESTAMP;