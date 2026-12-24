CREATE TABLE races (
  code TEXT PRIMARY KEY, created INTEGER NOT NULL, start INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX race_created ON races(created);
--> statement-breakpoint
CREATE TABLE drivers (
  code TEXT NOT NULL REFERENCES races(code) ON DELETE CASCADE,
  seat INTEGER NOT NULL CHECK (seat BETWEEN 1 AND 8),
  ticket TEXT NOT NULL, seen INTEGER NOT NULL,
  dist REAL NOT NULL DEFAULT 0, lane REAL NOT NULL DEFAULT 0,
  speed REAL NOT NULL DEFAULT 0, finish INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(code, seat)
);
