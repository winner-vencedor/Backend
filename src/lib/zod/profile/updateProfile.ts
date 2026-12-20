import {z} from "zod"

export const updateProfile=z.object({
                password:z.string(),
                newPassword:z.string()
                .min(8,"A nova senha deve ter pelo menos 8 caracteres")
                .regex(/[!@#$%^&*(),.?":{}|<>]/,{
                    message:"A nova senha deve conter um caractere especial"
                })
            })