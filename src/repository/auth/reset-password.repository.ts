import type {ResetPasswordInterface} from "../../services/auth/ports/reset-password.repository.ts"
import {passwordResetToken} from "../../db/schema/reset-password.ts"
import {db} from "../../db/index.ts"
import {eq, isNull,and,gt} from "drizzle-orm"
import {user} from "../../db/schema/user.ts"

export class ResetPasswords implements ResetPasswordInterface{
    private readonly database: typeof db
      constructor( database: typeof db){
        this.database=database
      }

   async findByEmail(email: string)  {
        const [currentUser]= await this.database
        .select({id:user.id,email:user.email})
        .from(user)
        .where(eq(user.email,email))
        .limit(1)

         return currentUser ?? null
    }

    async resetPasswordToken( userId: string, tokenHash: string,expiresAt: Date ) {
      await this.database.insert(passwordResetToken)
      .values({userId,tokenHash,expiresAt})  
    }

    async findByTokenHash(tokenHash: string) {
      const [resetToken]=await this.database.select({
        id:passwordResetToken.id,
        userId:passwordResetToken.userId,
        expiresAt:passwordResetToken.expiresAt,
        usedAt:passwordResetToken.usedAt
      }).from(passwordResetToken)
      .where(
        and(
        eq(passwordResetToken.tokenHash,tokenHash),
        isNull(passwordResetToken.usedAt))
      ).limit(1)

      return resetToken ?? null
      
    }

    async consumePasswordResetToken(resetTokenId: string, userId: string, passwordHash: string) {
      return await this.database.transaction(async (tx)=>{
        const [consumedToken]= await tx.update(passwordResetToken).set({usedAt:new Date()})
      .where(and(
        eq(passwordResetToken.id,resetTokenId),
        isNull(passwordResetToken.usedAt),
        gt(passwordResetToken.expiresAt,new Date())
      )).returning({id:passwordResetToken.id})

      if(! consumedToken){
        return false
      }

      const [updateUserPassword]= await tx.update(user).set({
        password:passwordHash,
        updatedAt:new Date()
      }).where(
        eq(user.id,userId)
      ).returning({id:user.id})

      if(!updateUserPassword){
        throw new Error("Usuário do token não encontrado")
      }

      return true
    
    })
    }
}