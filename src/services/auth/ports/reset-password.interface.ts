type UserResetPassword={
    id:string,
    email:string
}

export type PasswordResetTokenRecord={
    id:string;
    userId:string,
    expiresAt:Date,
    usedAt:Date | null
}


export interface ResetPasswordInterface{
    findByEmail(email:string):Promise<UserResetPassword | null>,
    resetPasswordToken(userId:string,tokenHash:string,expiresAt:Date):Promise<void>,
    findByTokenHash(tokenHash:string):Promise<PasswordResetTokenRecord | null>,
    consumePasswordResetToken(
        resetTokenId:string,
        userId:string,
        passwordHash:string
    ):Promise<boolean>
}