
export type body={
    email:string
}
export interface ForgotPasswordInterface{
    execute(email:string):Promise<void>
}