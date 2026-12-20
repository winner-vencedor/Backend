export type ProfileRecord ={
    id:string;
    name:string;
    email:string;
    phone:string;
    gender:"MALE" | "FEMALE",
    role:"USER" | "ADMIN" | "PLAYER",
    createdAt:Date
}

export type UpdatePasswordBody={
    password:string,
    newPassword:string
}

export type UpdatePasswordRecord={
    id:string,
    password:string
}

export interface ProfileRepository{
    findByUserId(userId:string):Promise<ProfileRecord | null>,
    findByPassword(requestUserSub:string):Promise<UpdatePasswordRecord | null>,
    updatePassword(newPasswordHash:string,userId:string):Promise<void>

}