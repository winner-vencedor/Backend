import type {FastifyRequest,FastifyReply} from "fastify"
import type {RegisterType} from "../../lib/zod/auth/register-schema.ts"
import type {UserRegisterService} from "../../services/auth/register.service.ts"


export class RegisterController{
    private readonly userService:UserRegisterService
    constructor( userService:UserRegisterService){
        this.userService=userService
    }

    register= async (request:FastifyRequest<{Body:RegisterType}>,reply:FastifyReply)=>{
        const data= request.body 
         await this.userService.register(data)
        
        return reply.status(201).send({message:"usuário criado"})
    }

    
}