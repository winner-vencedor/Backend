import "dotenv/config"
import {Pool} from "pg"
import {drizzle} from "drizzle-orm/node-postgres"
import {user} from "./schema/user.ts"
import {hashPassword} from "../utils/password.ts"

async function seed(){
    const {
        DATABASE_URL,
        ADMIN_NAME,
        ADMIN_EMAIL,
        ADMIN_PASSWORD,
        ADMIN_PHONE,
        ADMIN_GENDER

    }= process.env


    if(
        !DATABASE_URL ||
        !ADMIN_NAME ||
        !ADMIN_EMAIL ||
        !ADMIN_PASSWORD ||
        !ADMIN_PHONE ||
         (ADMIN_GENDER !== "MALE" && ADMIN_GENDER !== "FEMALE")
    ){
        throw new Error("falta variáveis de ambiente para criar o admin")
    }

    const pool= new Pool({connectionString:DATABASE_URL})

    try{
        const database= drizzle(pool)
        const passwordHash= await hashPassword(ADMIN_PASSWORD)
        
        const created= await database.insert(user).values({
            name:ADMIN_NAME,
            email:ADMIN_EMAIL,
            phone:ADMIN_PHONE,
            password:passwordHash,
            gender:ADMIN_GENDER,
            terms:true,
            role:"ADMIN"
        }).onConflictDoNothing({target:user.email})
        .returning({id:user.id})

        if(created.length === 0){
            console.log("Já existe um usuário com esse email;nenhum email foi criado")
            return
        }

    }finally{
        await pool.end()
        
    }
}

seed().catch((error:unknown)=>{
    console.error("Falha ao criar o admin:",error)
    process.exitCode=1
})