import {z} from "zod"


export const getProfileResponse=z.object({
    id:z.string(),
    name:z.string(),
    email:z.string().email(),
    phone:z.string(),
    gender:z.enum(["MALE", "FEMALE"]),
    role:z.enum(["USER","ADMIN","PLAYER"]),
    createdAt:z.string()
})