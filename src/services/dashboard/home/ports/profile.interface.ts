export type ProfileRecord ={
    id:string;
    name:string;
    email:string;
    phone:string;
    gender:"MALE" | "FEMALE",
    role:"USER" | "ADMIN" | "PLAYER",
    createdAt:Date
}

export interface ProfileRepository{
    findByUserId(userId:string):Promise<ProfileRecord | null>
}