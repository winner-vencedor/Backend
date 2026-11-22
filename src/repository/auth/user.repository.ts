import type { db } from "../../db/index.ts";
import type {UserRepositoryInterface} from "../../services/auth/ports/user-repository.interface.ts"
import { user } from "../../db/schema/user.ts";
import type { UserInsertData } from "../../db/schema/user.ts";
import { eq } from "drizzle-orm";

export class UserRepository implements UserRepositoryInterface {
  private readonly database: typeof db
  constructor(database: typeof db){
    this.database=database
  }
  
  async findByEmail(email: string) {
    const [userRecord] = await this.database
      .select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);
    return userRecord ?? null;
  }

  async findByPhone(phone: string) {
   const [userRecordPhone]= await this.database.select()
    .from(user)
    .where(eq(user.phone,phone))
    .limit(1)

    return userRecordPhone ?? null
  }

  async registerUser(UserData:UserInsertData){
    const [userRegister]= await this.database.insert(user).values(UserData).returning()
    return userRegister ?? null 
  }
}


