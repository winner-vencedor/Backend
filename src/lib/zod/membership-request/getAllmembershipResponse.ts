import { z } from "zod";

export const membershipRequestListItemSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  status: z.enum(["PENDING", "APPROVED", "REJECT"]),
  requestedAt: z.iso.datetime(),
  reviewedAt: z.iso.datetime().nullable(),
  name: z.string().trim().min(1),
  email: z.string().email(),
  phone: z.string().trim().min(1),
  position: z.enum(["GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD"]),
  height: z.number().positive(),
  weight: z.number().positive(),
  preferredFoot: z.enum(["LEFT", "RIGHT", "BOTH"]),
});

export const membershipRequestListResponseSchema =
  z.array(membershipRequestListItemSchema);