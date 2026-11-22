import {RefreshTokenService} from "../../services/auth/refresh.service.ts"
import type {FastifyRequest,FastifyReply} from "fastify"

export class refreshTokenController{
    private readonly refreshTokenservice:RefreshTokenService
    constructor(refreshTokenservice:RefreshTokenService){
        this.refreshTokenservice=refreshTokenservice
    }

    refreshController= async (request:FastifyRequest,reply:FastifyReply)=>{
        const {newAccessToken,newGenerateRefreshToken} = await this.refreshTokenservice.refresh(request.cookies.refresh_token)

            reply.setCookie("access_token",newAccessToken,{
                httpOnly:true,
                secure:process.env.NODE_ENV==="production",
                sameSite:"lax",
                path:"/",
                maxAge:60 * 15
            })


            reply.setCookie("refresh_token",newGenerateRefreshToken,{
                httpOnly:true,
                secure:process.env.NODE_ENV==="production",
                sameSite:"lax",
                path:"/auth",
                maxAge:60 * 60 * 24 * 7

            })

            return reply.status(200).send({message:"tokens renovados"})
    }
}

