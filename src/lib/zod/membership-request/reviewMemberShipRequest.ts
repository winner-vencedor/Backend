import { z } from "zod";

export const reviewMembershipRequestSchema = z.object({
  status: z.enum(["APPROVED", "REJECT"]),
});