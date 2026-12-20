import {describe,it,expect,vi,beforeEach} from "vitest"
import {NodemailerMailer} from "../../src/infra/mail/nodemailer-mailer.ts"
import {generateResetPasswordEmail} from "../../src/infra/mail/templates/reset-password.ts"

const {sendMail}= vi.hoisted(()=>({
    sendMail:vi.fn()
}))

vi.mock("nodemailer",()=>({
    default:{
        createTransport:vi.fn(()=>({
            sendMail,
        }))
    }
}))

vi.mock("../../src/config/env.ts",()=>({
    env:{
        SMTP_PORT:1025,
        MAIL_FROM:"winner@gmail.com"
    }
}))

describe("recuperação de senha com nodemailer",()=>{
    beforeEach(()=>{
        vi.clearAllMocks();
        sendMail.mockResolvedValue(undefined)
    })

    it("enviar email de recuperação de senha com dados correctos", async ()=>{
        const mailer=new NodemailerMailer()
        const link="http://localhost:3000/reset-password?token=abc123"
        const email=generateResetPasswordEmail(link,15)


        await mailer.send({
            to:"teste@gmail.com",
            subject:email.subject,
            html:email.html,
            text:email.text
        })

        expect(sendMail).toHaveBeenCalledTimes(1)
        expect(sendMail).toHaveBeenCalledWith({
            from:"winner@gmail.com",
            to:"teste@gmail.com",
            subject:"Reset your password",
            text:expect.stringContaining(link),
            html:expect.stringContaining(link)
        })
    })

      it("propaga erro se o envio falhar",async () =>{
            const mailer=new NodemailerMailer()
            const smtpError=new Error("falha na conexão SMTP");

            sendMail.mockRejectedValueOnce(smtpError)

            await expect(
                mailer.send({
                    to:"teste@gmail.com",
                    subject:"Reset your password",
                    text:"texto de email",
                    html:"<p>Texto de email </p>"
                })
            ).rejects.toBe(smtpError)
        })
})