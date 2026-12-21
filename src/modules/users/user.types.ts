
export type GridXRole = "PROSUMER" | "CONSUMER";

export interface SimulatedUser {
  simulationUserId: string;
  gridxUserId: string | null;
  name: string;
  email: string;
  gridxRole: GridXRole;
  accountStatus: string;
  managementStatus: UserManagementStatus;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface CreateSimulatedUserInput {
  name: string;
  email: string;
  password: string;
  gridxRole: GridXRole;
}

export interface UserCredentials {
  simulationUserId: string;
  password: string;
}

export interface UserAssignment {
  simulationUserId: string;
  executionId: string;
  assignedAt: string;
}

export type UserManagementStatus =
  | "CREATED"
  | "PENDING"
  | "ACTIVE"
  | "IN_USE"
  | "INACTIVE"
  | "FAILED"
  | "CLEANUP_PENDING"
  | "CLEANED";
