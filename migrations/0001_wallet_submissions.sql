CREATE TABLE IF NOT EXISTS wallet_submissions (
  address TEXT PRIMARY KEY,
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Hourly counter per hashed IP. Rows from earlier hours are deleted on each submit.
CREATE TABLE IF NOT EXISTS submission_limits (
  client TEXT PRIMARY KEY,
  hour INTEGER NOT NULL,
  count INTEGER NOT NULL
);
