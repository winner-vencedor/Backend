import { z } from "zod";

export const createMembershipRequestSchema = z.object({
  position: z.enum(["GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD"]),
  height: z.number().positive("A altura deve ser um número positivo"),
  weight: z.number().positive("O peso deve ser um número positivo"),
  preferredFoot: z.enum(["LEFT", "RIGHT", "BOTH"]),
})