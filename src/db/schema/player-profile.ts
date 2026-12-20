import {pgEnum,pgTable,text,varchar,timestamp,uuid,integer,numeric } from "drizzle-orm/pg-core"
import {user} from "./user.ts"

export const position=pgEnum("position",[
        "GOALKEEPER",
        "DEFENDER",
        "MIDFIELDER",
        "FORWARD"
])

export  const preferredFoot=pgEnum("preferred_foot",[
    "LEFT",
    "RIGHT",
    "BOTH"
])


export const playerProfile=pgTable("player_profile",{
    id:uuid("id").primaryKey().defaultRandom(),
    userId:uuid("user_id").notNull().unique().references(()=>user.id),
    position:position("position").notNull(),
    weight:numeric("weight",{
        mode:"number"
    }).notNull(),
    height:numeric("height",{
        mode:"number"
    }).notNull(),
    preferredFoot:preferredFoot("preferred_foot").notNull(),
    createdAT:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
    updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow()
})