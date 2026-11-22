import type {FastifyRequest,FastifyReply} from "fastify"
import {hasToken} from "../../utils/hash-token.ts"
import {RefreshTokenRepository} from "../../repository/auth/refresh-token.repository.ts"

export class UserLogoutService{
    private readonly refreshTokenRepository:RefreshTokenRepository
constructor(refreshTokenRepository:RefreshTokenRepository){
    this.refreshTokenRepository=refreshTokenRepository
}

async logout(refreshToken?:string){
 
    
if(!refreshToken) return

const TokenHash= await hasToken(refreshToken)
await this.refreshTokenRepository.revokeRefreshTokenByHash(TokenHash)
    
}
}