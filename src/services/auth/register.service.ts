import { hashPassword } from "../../utils/password.ts"
import type { RegisterType } from "../../lib/zod/register-schema.ts"
import { ConflitError } from "../../shared/errors/app-error.ts"
import type { UserRepositoryInterface } from "./ports/user-repository.interface.ts"


export class UserRegisterService{
  private readonly userRepository:UserRepositoryInterface
    constructor(  userRepository:UserRepositoryInterface){
        this.userRepository=userRepository
    }

    async register(data:RegisterType){
        
        const userExiste= await this.userRepository.findByEmail(data.email) 

        if(userExiste){
            throw new ConflitError("Email já cadastrado")
        }

        const existingPhone= await this.userRepository.findByPhone(data.phone)

        if(existingPhone){
            throw new ConflitError("Número de telefone já cadastrado")
        }

        const passwordHash=await hashPassword(data.password)
        const userRegister= await this.userRepository.registerUser({...data,password:passwordHash})

        return userRegister
    }
}