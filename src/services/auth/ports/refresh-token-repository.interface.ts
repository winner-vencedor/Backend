
export type NewRefreshTokenData={
    userId:string,
    tokenHash:string,
    expiresAt:Date
}

export type StoredRefreshToken={
    refreshTokenId:string,
    userId:string,
    email:string,
    role:"USER"|"ADMIN" |"PLAYER",
    revokeAt:Date | null,
    expiresAt:Date

}

export interface RefreshTokenRepositoryInterface{
    createRefreshToken(data:NewRefreshTokenData):Promise<void>
    findRefreshTokenHash(tokenHash:string):Promise<StoredRefreshToken | null>
    revokeRefreshTokenById(refreshTokenId:string):Promise<void>
    revokeRefreshTokenByHash(tokenHash:string):Promise<void>
}