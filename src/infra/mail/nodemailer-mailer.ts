import type {Mailer,MailMessage} from "../../services/auth/ports/mailer.repository.ts"
import nodemailer from "nodemailer"
import {env} from "../../config/env.ts"

export class NodemailerMailer implements Mailer{
    private readonly transporter= nodemailer.createTransport({
        host:"localhost",//env.SMTP_HOST,
        port:env.SMTP_PORT,
        // secure:env.SMTP_SECURE,
        // auth:{
        //     user:env.SMTP_USER,
        //     pass:env.SMTP_PASSWORD
        // }
    })

    async send(message: MailMessage): Promise<void> {
        await this.transporter.sendMail({
            from:env.MAIL_FROM,
            to:message.to,
            subject:message.subject,
            html:message.html,
            text:message.text
        })
    }

}