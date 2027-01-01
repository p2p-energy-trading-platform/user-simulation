CREATE TABLE IF NOT EXISTS cleanup_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    simulation_user_id TEXT NOT NULL,
    result TEXT NOT NULL,
    reason TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY(simulation_user_id)
      REFERENCES simulated_users(simulation_user_id)
);

ALTER TABLE simulated_users ADD COLUMN simulator_owned INTEGER NOT NULL DEFAULT 1;
ALTER TABLE simulated_users ADD COLUMN simulation_environment TEXT NOT NULL DEFAULT 'development';
