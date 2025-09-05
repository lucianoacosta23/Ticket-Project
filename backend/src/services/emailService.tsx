import nodemailer from "nodemailer"
import type { Transporter } from "nodemailer"
import { logger } from "../utils/logger"
import type { Payment, Ticket } from "../models"

export class EmailService {
  private static transporter: Transporter

  static async initialize(): Promise<void> {
    this.transporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST,
      port: Number.parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    // Verify connection
    try {
      await this.transporter.verify()
      logger.info("Email service initialized successfully")
    } catch (error) {
      logger.error("Email service initialization failed:", error)
    }
  }

  static async sendPaymentConfirmation(payment: Payment): Promise<void> {
    try {
      const subject = `Confirmación de compra - ${payment.event.name}`
      const html = this.generatePaymentConfirmationHTML(payment)
      const text = this.generatePaymentConfirmationText(payment)

      await this.transporter.sendMail({
        from: process.env.FROM_EMAIL || "noreply@ticketing.com",
        to: payment.buyer.email,
        subject,
        html,
        text,
      })

      logger.info("Payment confirmation email sent", {
        paymentId: payment.id,
        recipient: payment.buyer.email,
      })
    } catch (error) {
      logger.error("Error sending payment confirmation email:", error)
      throw error
    }
  }

  static async sendTicketEmail(ticket: Ticket): Promise<void> {
    try {
      const subject = `Tu entrada para ${ticket.event.name}`
      const html = this.generateTicketHTML(ticket)
      const text = this.generateTicketText(ticket)

      await this.transporter.sendMail({
        from: process.env.FROM_EMAIL || "noreply@ticketing.com",
        to: ticket.attendeeEmail,
        subject,
        html,
        text,
      })

      logger.info("Ticket email sent", {
        ticketId: ticket.id,
        recipient: ticket.attendeeEmail,
      })
    } catch (error) {
      logger.error("Error sending ticket email:", error)
      throw error
    }
  }

  static async sendPasswordReset(email: string, resetToken: string): Promise<void> {
    try {
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`
      const subject = "Restablecer contraseña"

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Restablecer contraseña</h2>
          <p>Has solicitado restablecer tu contraseña. Haz clic en el siguiente enlace para continuar:</p>
          <p><a href="${resetUrl}" style="background: #1F3A93; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">Restablecer contraseña</a></p>
          <p>Este enlace expirará en 1 hora.</p>
          <p>Si no solicitaste este cambio, puedes ignorar este email.</p>
        </div>
      `

      const text = `
        Restablecer contraseña
        
        Has solicitado restablecer tu contraseña. Visita el siguiente enlace para continuar:
        ${resetUrl}
        
        Este enlace expirará en 1 hora.
        Si no solicitaste este cambio, puedes ignorar este email.
      `

      await this.transporter.sendMail({
        from: process.env.FROM_EMAIL || "noreply@ticketing.com",
        to: email,
        subject,
        html,
        text,
      })

      logger.info("Password reset email sent", { recipient: email })
    } catch (error) {
      logger.error("Error sending password reset email:", error)
      throw error
    }
  }

  private static generatePaymentConfirmationHTML(payment: Payment): string {
    const eventDate = new Date(payment.event.eventDate).toLocaleDateString("es-AR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

    const bundleUrl = payment.ticketBundles[0]?.bundleUrl || "#"

    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #1F3A93; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0;">¡Compra confirmada!</h1>
        </div>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px;">
          <h2 style="color: #1F3A93; margin-top: 0;">Detalles del evento</h2>
          <p><strong>Evento:</strong> ${payment.event.name}</p>
          <p><strong>Fecha:</strong> ${eventDate}</p>
          <p><strong>Ubicación:</strong> ${payment.event.location}</p>
          
          <h3 style="color: #1F3A93;">Detalles de la compra</h3>
          <p><strong>Cantidad de entradas:</strong> ${payment.ticketBundles[0]?.quantity || 1}</p>
          <p><strong>Tipo:</strong> ${payment.ticketBundles[0]?.ticketType?.toUpperCase() || "GENERAL"}</p>
          <p><strong>Total pagado:</strong> $${payment.amountTotal.toLocaleString("es-AR")}</p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
            <h3 style="color: #F39C12; margin-top: 0;">Próximos pasos</h3>
            <p>Para generar tus entradas con código QR, visita el siguiente enlace:</p>
            <a href="${bundleUrl}" style="background: #F39C12; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 10px 0;">Generar mis entradas</a>
            <p style="font-size: 14px; color: #666;">Este enlace expirará en 48 horas</p>
          </div>
          
          <p style="font-size: 14px; color: #666;">
            Si tienes alguna pregunta, no dudes en contactarnos.
          </p>
        </div>
      </div>
    `
  }

  private static generatePaymentConfirmationText(payment: Payment): string {
    const eventDate = new Date(payment.event.eventDate).toLocaleDateString("es-AR")
    const bundleUrl = payment.ticketBundles[0]?.bundleUrl || "#"

    return `
¡Compra confirmada!

Detalles del evento:
- Evento: ${payment.event.name}
- Fecha: ${eventDate}
- Ubicación: ${payment.event.location}

Detalles de la compra:
- Cantidad: ${payment.ticketBundles[0]?.quantity || 1} entradas
- Tipo: ${payment.ticketBundles[0]?.ticketType?.toUpperCase() || "GENERAL"}
- Total: $${payment.amountTotal.toLocaleString("es-AR")}

Para generar tus entradas con código QR, visita:
${bundleUrl}

Este enlace expirará en 48 horas.
    `
  }

  private static generateTicketHTML(ticket: Ticket): string {
    const eventDate = new Date(ticket.event.eventDate).toLocaleDateString("es-AR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #1F3A93; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0;">Tu entrada está lista</h1>
        </div>
        
        <div style="background: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px;">
          <h2 style="color: #1F3A93; margin-top: 0;">${ticket.event.name}</h2>
          <p><strong>Fecha:</strong> ${eventDate}</p>
          <p><strong>Ubicación:</strong> ${ticket.event.location}</p>
          <p><strong>Tipo de entrada:</strong> ${ticket.ticketType.toUpperCase()}</p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
            <h3 style="color: #F39C12; margin-top: 0;">Titular de la entrada</h3>
            <p><strong>${ticket.attendeeFullName}</strong></p>
            <p>DNI: ${ticket.attendeeDni}</p>
          </div>
          
          <div style="text-align: center; margin: 20px 0;">
            <a href="${ticket.ticketUrl}" style="background: #F39C12; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Ver entrada con QR</a>
          </div>
          
          <p style="font-size: 14px; color: #666;">
            Presenta esta entrada en el evento. El código QR será escaneado en la entrada.
          </p>
        </div>
      </div>
    `
  }

  private static generateTicketText(ticket: Ticket): string {
    const eventDate = new Date(ticket.event.eventDate).toLocaleDateString("es-AR")

    return `
Tu entrada está lista

${ticket.event.name}
Fecha: ${eventDate}
Ubicación: ${ticket.event.location}
Tipo: ${ticket.ticketType.toUpperCase()}

Titular: ${ticket.attendeeFullName}
DNI: ${ticket.attendeeDni}

Ver entrada con QR: ${ticket.ticketUrl}

Presenta esta entrada en el evento.
    `
  }
}
