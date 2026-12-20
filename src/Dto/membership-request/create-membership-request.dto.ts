import type { z } from "zod";
import type { createMembershipRequestSchema } from "../../lib/zod/membership-request/createMembershipRequest.ts";

export type CreateMembershipRequestDtos = z.infer<
  typeof createMembershipRequestSchema
>;