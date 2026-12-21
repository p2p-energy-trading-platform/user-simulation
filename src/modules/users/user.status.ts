
import type { UserManagementStatus } from "./user.types.js";

const transitions: Record<
  UserManagementStatus,
  UserManagementStatus[]
> = {
  CREATED: ["PENDING", "FAILED"],
  PENDING: ["ACTIVE", "FAILED"],
  ACTIVE: ["IN_USE", "INACTIVE", "CLEANUP_PENDING"],
  IN_USE: ["ACTIVE", "INACTIVE", "FAILED"],
  INACTIVE: ["ACTIVE", "CLEANUP_PENDING"],
  FAILED: ["PENDING", "CLEANUP_PENDING"],
  CLEANUP_PENDING: ["CLEANED"],
  CLEANED: [],
};

export function canTransition(
  current: UserManagementStatus,
  next: UserManagementStatus,
): boolean {
  return transitions[current].includes(next);
}

export function validateTransition(
  current: UserManagementStatus,
  next: UserManagementStatus,
): void {
  if (!canTransition(current, next)) {
    throw new Error(
      `Invalid user status transition: ${current} -> ${next}`,
    );
  }
}
