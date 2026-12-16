
import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  password: z.string().min(12).max(128),
  gridxRole: z.enum(["PROSUMER", "CONSUMER"]),
});

export type ValidatedCreateUser = z.infer<
  typeof createUserSchema
>;

export function validateCreateUser(input: unknown) {
  return createUserSchema.parse(input);
}
