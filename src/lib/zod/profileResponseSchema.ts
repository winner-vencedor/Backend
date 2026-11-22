import {z} from "zod"

export const profileResponseDto=z.object({
    id:z.string().uuid(),
    name:z.string(),
    emial:z.string().email(),
    phone:z.string(),
    gender:z.enum(["MALE","FEMALE"]),
    role:z.enum(["USER","ADMIN","PLAYER"]),
    createdAt:z.string().datetime()
})

export type ProfileResponseDto= z.infer<typeof profileResponseDto>