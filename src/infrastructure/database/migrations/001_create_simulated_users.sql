
CREATE TABLE IF NOT EXISTS simulated_users (
    simulation_user_id TEXT PRIMARY KEY,
    gridx_user_id TEXT UNIQUE,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    gridx_role TEXT NOT NULL,
    account_status TEXT NOT NULL DEFAULT 'UNKNOWN',
    management_status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_used_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_users_status
ON simulated_users(management_status);

CREATE INDEX IF NOT EXISTS idx_users_role
ON simulated_users(gridx_role);

CREATE TABLE IF NOT EXISTS user_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    simulation_user_id TEXT NOT NULL,
    previous_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    reason TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY(simulation_user_id)
      REFERENCES simulated_users(simulation_user_id)
);

CREATE TABLE IF NOT EXISTS user_credentials (
    simulation_user_id TEXT PRIMARY KEY,
    encrypted_password TEXT NOT NULL,
    credential_version INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY(simulation_user_id)
      REFERENCES simulated_users(simulation_user_id)
);

CREATE TABLE IF NOT EXISTS user_assignments (
    simulation_user_id TEXT PRIMARY KEY,
    execution_id TEXT NOT NULL,
    assigned_at TEXT NOT NULL,
    FOREIGN KEY(simulation_user_id)
      REFERENCES simulated_users(simulation_user_id)
);
