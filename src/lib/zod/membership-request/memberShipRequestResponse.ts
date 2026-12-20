import { z } from "zod";

export const membershipRequestResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["PENDING", "APPROVED", "REJECT"]),
  requestedAt: z.iso.datetime(),
  reviewedAt: z.iso.datetime().nullable(),
});

export const createMembershipRequestResponseSchema =
  membershipRequestResponseSchema.extend({
    message: z.string().min(1),
  });