export function generateResetPasswordEmail(link: string,time:number){
    return{
        subject:"Reset your password",
        text:`We received a request to reset your password. Click the link below to reset it. This link will expire in ${time} minutes.\n\n${link}`,
        html:`
        <h1>Recuperação de senha</h1>
        <p>Recebemos uma solicitação para alterar a sua senha.</p>
        <p>
          <a href="${link}">
            Alterar minha senha
          </a>
        </p>  
        <p>Este link expira em ${time} minutos.</p>`  
    }
}