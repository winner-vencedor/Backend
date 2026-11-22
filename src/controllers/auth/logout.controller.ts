import type {FastifyRequest,FastifyReply} from "fastify"
import {UserLogoutService} from "../../services/auth/logout.service.ts"

export class logoutController{
    private logoutController:UserLogoutService
    constructor( logoutController:UserLogoutService){
        this.logoutController=logoutController
    }

    logout= async (request:FastifyRequest,reply:FastifyReply) =>{
        
        const userLogout=await this.logoutController.logout(request.cookies.refresh_token)

        reply.clearCookie("access_token",{
            path:"/"
        })

        reply.clearCookie("refresh_token",{
            path:"/auth"
        })

        return reply.status(200).send({message:"Logout realizado com sucesso",data:userLogout})

    }
    
}