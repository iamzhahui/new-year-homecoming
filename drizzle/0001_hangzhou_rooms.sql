CREATE TABLE `hangzhou_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`state` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `hangzhou_rooms_updated` ON `hangzhou_rooms` (`updated`);