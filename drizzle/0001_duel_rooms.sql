CREATE TABLE duel_rooms (
 code TEXT PRIMARY KEY,
 game INTEGER NOT NULL CHECK (game BETWEEN 22 AND 28),
 created INTEGER NOT NULL,
 host TEXT NOT NULL,
 guest TEXT,
 seen1 INTEGER NOT NULL,
 seen2 INTEGER NOT NULL DEFAULT 0,
 start INTEGER NOT NULL DEFAULT 0,
 revision INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX duel_expiry ON duel_rooms(created);
