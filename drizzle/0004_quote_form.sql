ALTER TABLE `quotes` ADD `condition_note` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `pickup_note` text;--> statement-breakpoint
ALTER TABLE `request_shops` ADD `form_token` text NOT NULL;--> statement-breakpoint
ALTER TABLE `request_shops` ADD `submitted_at` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `request_shops_form_token_unique` ON `request_shops` (`form_token`);