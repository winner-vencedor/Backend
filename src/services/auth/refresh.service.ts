import { RefreshTokenRepository } from "../../repository/auth/refresh-token.repository.ts"
import { UnauthorizedError } from "../../shared/errors/app-error.ts"
import { hasToken } from "../../utils/hash-token.ts"
import { generateRefreshToken } from "../../utils/token.ts"


type UserRole = "USER" | "ADMIN" | "PLAYER";

type SignAccessToken = (
	email: string,
	userId: string,
	role: UserRole,
) => string;

export class RefreshTokenService{
    private readonly refreshToken:RefreshTokenRepository
    private signAccessToken:SignAccessToken

    constructor(
        refreshToken:RefreshTokenRepository,
        signAccessToken:SignAccessToken
    ){
        this.refreshToken= refreshToken,
        this.signAccessToken= signAccessToken
    }

    async refresh(refreshToken?:string){
        if(!refreshToken){

            throw new UnauthorizedError("Refresh token ausente")
        }

        const refreshTokenHash= await hasToken(refreshToken)

        const storedToken= await this.refreshToken.findRefreshTokenHash(refreshTokenHash)

        if(!storedToken){
            throw new UnauthorizedError("Refresh token inválido")
        }

        if(storedToken.revokeAt){
                throw new UnauthorizedError("Refresh token revogado") 
        }

        if(storedToken.expiresAt <= new Date){
            throw new UnauthorizedError("Refresh token expirado")
        }

        await this.refreshToken.revokeRefreshTokenById(storedToken.refreshTokenId)

        const newGenerateRefreshToken= generateRefreshToken()
        const newRefreshTokenHash= hasToken(newGenerateRefreshToken)

        const refreshTokenExpiresAt = new Date(
			Date.now() + 1000 * 60 * 60 * 24 * 7,
		);

        await this.refreshToken.createRefreshToken({
            userId:storedToken.userId,
            tokenHash:newRefreshTokenHash,
            expiresAt:refreshTokenExpiresAt

        })

        const newAccessToken= this.signAccessToken(
            
            storedToken.email,
            storedToken.userId,
            storedToken.role
        )

        return {newAccessToken,newGenerateRefreshToken}
    }

}