CREATE TABLE `message_templates` (
	`key` text PRIMARY KEY NOT NULL,
	`body` text NOT NULL,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
ALTER TABLE `requests` ADD `pickup_date` text;--> statement-breakpoint
ALTER TABLE `requests` ADD `pickup_time` text;