import {z} from "zod"

const envSchema=z.object({
    NODE_ENV:z.enum(["development","production","test"]).default("development"),
    PORT:z.coerce.number().default(3333),
    DATABASE_URL:z.string().url(),
    JWT_SECRET:z.string().min(16),
    SMTP_SECURE:z.enum(["true","false"]).default("false").transform((value)=> value === "true"),
    SMTP_HOST:z.string(),
    SMTP_PORT:z.coerce.number(),
    SMTP_USER:z.string(),
    SMTP_PASSWORD:z.string(),
    MAIL_FROM:z.string().email(),
    FRONTEND_URL:z.string().url(),
    ADMIN_NAME:z.string(),
    ADMIN_EMAIL:z.string().email(),
    ADMIN_PASSWORD:z.string(),
    ADMIN_PHONE:z.coerce.number(),
    ADMIN_GENDER:z.string()
})


export const env=envSchema.parse(process.env)
