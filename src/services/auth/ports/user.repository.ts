import type { UserInsertData,User} from "../../../db/schema/user.ts"


export interface UserRepositoryInterface{
    findByEmail(email:string):Promise<User | null>;
    registerUser(data:UserInsertData):Promise<User | null>
    findByPhone(phone:string):Promise<User | null>
}