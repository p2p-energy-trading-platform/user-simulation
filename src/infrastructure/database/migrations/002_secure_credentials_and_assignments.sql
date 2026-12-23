CREATE TABLE IF NOT EXISTS user_assignments_v2 (
    simulation_user_id TEXT PRIMARY KEY,
    execution_id TEXT NOT NULL,
    scenario_role TEXT,
    assigned_at TEXT NOT NULL,
    FOREIGN KEY(simulation_user_id)
      REFERENCES simulated_users(simulation_user_id)
);
