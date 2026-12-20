import type { FastifyRequest, FastifyReply } from "fastify"
import type { loginType } from "../../lib/zod/auth/login-schema.ts"
import type { LoginService } from "../../services/auth/login.service.ts"

export class loginController{
    private readonly loginService:LoginService
    constructor(loginService:LoginService){
        this.loginService=loginService
    }

     Login= async (request:FastifyRequest<{Body:loginType}>,reply:FastifyReply)=>{
        const {email,password}= request.body

        const {accessToken,refreshToken,role}=await this.loginService.execute(email,password)

        reply.setCookie("access_token",accessToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production",
            sameSite:"lax",
            path:"/",
            maxAge:60 * 15
        })


        reply.setCookie("refresh_token",refreshToken,{
            httpOnly:true,
            secure:process.env.NODE_ENV==="production",
            sameSite:"lax",
            path:"/auth",
            maxAge:60 *60 * 24 * 7
        })

        return reply.status(200).send({message:"Login feito com sucesso",role})
    }
}