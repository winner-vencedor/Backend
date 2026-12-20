export type ProfileResponseDto={
    id:string;
    name:string;
    email:string;
    phone:string;
    gender:"MALE" | "FEMALE";   
    role:"USER" | "ADMIN" | "PLAYER",
    createdAt:string
}