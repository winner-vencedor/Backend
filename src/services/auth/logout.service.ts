import { hasToken } from "../../utils/hash-token.ts"
import type { RefreshTokenRepositoryInterface } from "./ports/refresh-token.repository.ts"

export class UserLogoutService{
    private readonly refreshTokenRepository:RefreshTokenRepositoryInterface
constructor(refreshTokenRepository:RefreshTokenRepositoryInterface){
    this.refreshTokenRepository=refreshTokenRepository
}

async logout(refreshToken?:string){
 
    
if(!refreshToken) return

const TokenHash= await hasToken(refreshToken)
await this.refreshTokenRepository.revokeRefreshTokenByHash(TokenHash)
    
}
}