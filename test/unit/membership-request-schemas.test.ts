import { describe, expect, it } from "vitest";
import { createMembershipRequestSchema } from "../../src/lib/zod/membership-request/createMembershipRequest.ts";
import {
  createMembershipRequestResponseSchema,
  membershipRequestResponseSchema,
} from "../../src/lib/zod/membership-request/memberShipRequestResponse.ts";
import { membershipRequestListResponseSchema } from "../../src/lib/zod/membership-request/getAllmembershipResponse.ts";

describe("membership request schemas", () => {
  it("rejects non-positive player measurements", () => {
    const result = createMembershipRequestSchema.safeParse({
      position: "MIDFIELDER",
      height: 0,
      weight: 72,
      preferredFoot: "RIGHT",
    });

    expect(result.success).toBe(false);
  });

  it("accepts ISO date strings in the request summary response", () => {
    const result = membershipRequestResponseSchema.safeParse({
      id: "19e0bdcb-969c-44c5-9d62-ced011246a8c",
      status: "PENDING",
      requestedAt: "2026-12-17T14:00:00.000Z",
      reviewedAt: null,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(typeof result.data.requestedAt).toBe("string");
    }
  });

  it("accepts the create response with its message and summary fields", () => {
    const result = createMembershipRequestResponseSchema.safeParse({
      id: "19e0bdcb-969c-44c5-9d62-ced011246a8c",
      status: "PENDING",
      requestedAt: "2026-12-17T14:00:00.000Z",
      reviewedAt: null,
      message: "Solicitação criada.",
    });

    expect(result.success).toBe(true);
  });

  it("validates list timestamps in the same ISO string format as the API", () => {
    const result = membershipRequestListResponseSchema.safeParse([
      {
        id: "19e0bdcb-969c-44c5-9d62-ced011246a8c",
        userId: "e26c0c3d-2f4d-4c12-9502-972c3dc070af",
        status: "PENDING",
        requestedAt: "2026-12-17T14:00:00.000Z",
        reviewedAt: null,
        name: "Jogador",
        email: "player@example.com",
        phone: "900000000",
        position: "MIDFIELDER",
        height: 1.8,
        weight: 72,
        preferredFoot: "RIGHT",
      },
    ]);

    expect(result.success).toBe(true);
  });

  it("rejects invalid date strings in response data", () => {
    const result = membershipRequestResponseSchema.safeParse({
      id: "19e0bdcb-969c-44c5-9d62-ced011246a8c",
      status: "PENDING",
      requestedAt: "not-a-date",
      reviewedAt: null,
    });

    expect(result.success).toBe(false);
  });
});
