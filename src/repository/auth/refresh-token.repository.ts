import { user } from "../../db/schema/user.ts";
import { eq } from "drizzle-orm";
import { refreshToken } from "../../db/schema/refresh-token.ts";
import { db } from "../../db/index.ts";
import type { RefreshTokenRepositoryInterface, NewRefreshTokenData } from "../../services/auth/ports/refresh-token-repository.interface.ts";

export class RefreshTokenRepository implements RefreshTokenRepositoryInterface {
  private readonly database:typeof db 
  constructor( database:typeof db ){
    this.database=database
  }
  async createRefreshToken(data: NewRefreshTokenData): Promise<void> {
    await this.database
      .insert(refreshToken)
      .values(data);
  }

  async findRefreshTokenHash(tokenHash: string) {
    const [refreshTokens] = await this.database
      .select({
        refreshTokenId:refreshToken.id,
         userId:user.id,
                email:user.email,
                role:user.role,
                revokeAt:refreshToken.revokeAt,
                expiresAt:refreshToken.expiresAt,
                tokenHash:refreshToken.tokenHash
      })
      .from(refreshToken)
      .innerJoin(user,eq(refreshToken.userId,user.id))
      .where(eq(refreshToken.tokenHash, tokenHash))
      .limit(1);
    return refreshTokens ?? null;
  }

  async revokeRefreshTokenById(refreshTokenId: string) {
    await this.database.
      update(refreshToken)
      .set({ revokeAt: new Date() })
      .where(eq(refreshToken.id, refreshTokenId));
  }

  async revokeRefreshTokenByHash(tokenHash: string) {
    await this.database.
      update(refreshToken)
      .set({ revokeAt: new Date() })
      .where(eq(refreshToken.tokenHash, tokenHash));
  }
}
