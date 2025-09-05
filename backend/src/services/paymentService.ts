import { MercadoPagoConfig, Preference, Payment as MPPayment } from "mercadopago"
import crypto from "crypto"
import { createError } from "../middleware/errorHandler"
import { logger } from "../utils/logger"
import type { TicketType, PaymentStatus } from "../types"
import { Payment, Event, User, TicketBundle, RRPPLink } from "../models"
import type { EntityManager } from "@mikro-orm/core"

// Initialize Mercado Pago
const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN!,
  options: {
    timeout: 5000,
    idempotencyKey: "dev",
  },
})

const preference = new Preference(client)
const mpPayment = new MPPayment(client)

export interface CreatePaymentData {
  eventId: string
  ticketType: TicketType
  quantity: number
  buyerEmail: string
  buyerFirstName: string
  buyerLastName: string
  buyerPhone?: string
  rrppToken?: string // Optional RRPP link token
}

export interface PaymentPreferenceResponse {
  preferenceId: string
  initPoint: string
  sandboxInitPoint: string
  qrCode: string
  paymentId: string
}

export class PaymentService {
  static async createPaymentPreference(data: CreatePaymentData, em: EntityManager): Promise<PaymentPreferenceResponse> {
    try {
      // Get event details
      const event = await em.findOne(Event, { id: data.eventId }, { populate: ["owner"] })
      if (!event) {
        throw createError("Event not found", 404)
      }

      if (!event.isActive) {
        throw createError("Event is not active", 400)
      }

      if (event.isExpired) {
        throw createError("Event has expired", 400)
      }

      // Check ticket availability
      if (event.availableTickets < data.quantity) {
        throw createError("Not enough tickets available", 400)
      }

      // Get or create buyer
      let buyer = await em.findOne(User, { email: data.buyerEmail })
      if (!buyer) {
        // Create client user automatically
        const { AuthUtils } = await import("../utils/auth")
        buyer = new User()
        buyer.email = data.buyerEmail
        buyer.firstName = data.buyerFirstName
        buyer.lastName = data.buyerLastName
        buyer.role = "client" as any
        buyer.phone = data.buyerPhone
        buyer.passwordHash = await AuthUtils.hashPassword(crypto.randomBytes(32).toString("hex"))
        buyer.emailVerified = false
        em.persist(buyer)
      }

      // Calculate pricing
      const ticketPrice = data.ticketType === "vip" ? event.vipPrice : event.generalPrice
      const baseAmount = ticketPrice * data.quantity
      const commissionRate = Number.parseFloat(process.env.DEVELOPER_COMMISSION_RATE || "0.10")
      const commissionAmount = baseAmount * commissionRate
      const totalAmount = baseAmount + commissionAmount

      // Handle RRPP commission if applicable
      let rrppUser: User | null = null
      let rrppLink: RRPPLink | null = null
      let rrppCommissionRate = 0

      if (data.rrppToken) {
        rrppLink = await em.findOne(
          RRPPLink,
          { linkToken: data.rrppToken, event: event.id, isActive: true },
          { populate: ["rrpp"] },
        )

        if (rrppLink) {
          rrppUser = rrppLink.rrpp || null
          rrppCommissionRate = rrppLink.commissionRate
          // Track click/visit
          rrppLink.incrementClick()
        }
      }

      // Create payment record
      const payment = new Payment()
      payment.amountBase = baseAmount
      payment.amountTotal = totalAmount
      payment.commissionAmount = commissionAmount
      payment.rrppCommissionRate = rrppCommissionRate
      payment.buyer = buyer
      payment.event = event
      payment.rrpp = rrppUser
      payment.status = "pending" as PaymentStatus
      em.persist(payment)

      await em.flush()

      // Create Mercado Pago preference
      const preferenceData = {
        items: [
          {
            id: `ticket-${event.id}-${data.ticketType}`,
            title: `${event.name} - ${data.ticketType.toUpperCase()} (x${data.quantity})`,
            description: `Entradas para ${event.name} - ${new Date(event.eventDate).toLocaleDateString("es-AR")}`,
            category_id: "tickets",
            quantity: 1,
            currency_id: "ARS",
            unit_price: totalAmount,
          },
        ],
        payer: {
          name: data.buyerFirstName,
          surname: data.buyerLastName,
          email: data.buyerEmail,
          phone: data.buyerPhone
            ? {
                area_code: "11",
                number: data.buyerPhone.replace(/\D/g, ""),
              }
            : undefined,
        },
        back_urls: {
          success: `${process.env.FRONTEND_URL}/payment/success?payment_id=${payment.id}`,
          failure: `${process.env.FRONTEND_URL}/payment/failure?payment_id=${payment.id}`,
          pending: `${process.env.FRONTEND_URL}/payment/pending?payment_id=${payment.id}`,
        },
        auto_return: "approved",
        notification_url: `${process.env.BACKEND_URL || "http://localhost:3001"}/api/v1/payments/webhook`,
        external_reference: payment.id,
        expires: true,
        expiration_date_from: new Date().toISOString(),
        expiration_date_to: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
        metadata: {
          payment_id: payment.id,
          event_id: event.id,
          ticket_type: data.ticketType,
          quantity: data.quantity,
          rrpp_token: data.rrppToken || null,
        },
      }

      const mpPreference = await preference.create({ body: preferenceData })

      // Update payment with MP preference ID
      payment.paymentProviderId = mpPreference.id
      payment.paymentProviderData = mpPreference
      await em.flush()

      logger.info("Payment preference created", {
        paymentId: payment.id,
        preferenceId: mpPreference.id,
        amount: totalAmount,
        eventId: event.id,
      })

      return {
        preferenceId: mpPreference.id!,
        initPoint: mpPreference.init_point!,
        sandboxInitPoint: mpPreference.sandbox_init_point!,
        qrCode: mpPreference.qr_code!,
        paymentId: payment.id,
      }
    } catch (error) {
      logger.error("Error creating payment preference:", error)
      throw error instanceof Error && error.message.includes("not found")
        ? error
        : createError("Failed to create payment preference", 500)
    }
  }

  static async handleWebhook(body: any, signature: string, em: EntityManager): Promise<void> {
    try {
      // Verify webhook signature
      if (!this.verifyWebhookSignature(body, signature)) {
        throw createError("Invalid webhook signature", 401)
      }

      const { type, data } = body

      if (type === "payment") {
        await this.processPaymentWebhook(data.id, em)
      }

      logger.info("Webhook processed successfully", { type, dataId: data?.id })
    } catch (error) {
      logger.error("Webhook processing failed:", error)
      throw error
    }
  }

  private static async processPaymentWebhook(mpPaymentId: string, em: EntityManager): Promise<void> {
    try {
      // Get payment details from Mercado Pago
      const mpPaymentData = await mpPayment.get({ id: mpPaymentId })

      if (!mpPaymentData.external_reference) {
        logger.warn("Payment without external reference", { mpPaymentId })
        return
      }

      // Find our payment record
      const payment = await em.findOne(
        Payment,
        { id: mpPaymentData.external_reference },
        { populate: ["buyer", "event", "rrpp"] },
      )

      if (!payment) {
        logger.warn("Payment not found for external reference", {
          externalReference: mpPaymentData.external_reference,
        })
        return
      }

      // Update payment status
      const oldStatus = payment.status
      payment.status = this.mapMPStatusToPaymentStatus(mpPaymentData.status!)
      payment.paymentProviderData = mpPaymentData

      logger.info("Payment status updated", {
        paymentId: payment.id,
        oldStatus,
        newStatus: payment.status,
        mpStatus: mpPaymentData.status,
      })

      // If payment approved, create ticket bundle
      if (payment.status === "approved" && oldStatus !== "approved") {
        await this.createTicketBundle(payment, em)

        // Update RRPP link statistics
        if (payment.rrpp) {
          const rrppLink = await em.findOne(RRPPLink, {
            event: payment.event.id,
            rrpp: payment.rrpp.id,
          })
          if (rrppLink) {
            rrppLink.recordSale(payment.amountBase)
          }
        }

        // Send confirmation email
        await this.sendPaymentConfirmationEmail(payment)
      }

      await em.flush()
    } catch (error) {
      logger.error("Error processing payment webhook:", error)
      throw error
    }
  }

  private static async createTicketBundle(payment: Payment, em: EntityManager): Promise<void> {
    try {
      const metadata = payment.paymentProviderData?.metadata || {}
      const ticketType = metadata.ticket_type || "general"
      const quantity = metadata.quantity || 1

      const bundle = new TicketBundle()
      bundle.ticketType = ticketType
      bundle.quantity = quantity
      bundle.payment = payment
      em.persist(bundle)

      logger.info("Ticket bundle created", {
        paymentId: payment.id,
        bundleId: bundle.id,
        ticketType,
        quantity,
      })
    } catch (error) {
      logger.error("Error creating ticket bundle:", error)
      throw error
    }
  }

  private static async sendPaymentConfirmationEmail(payment: Payment): Promise<void> {
    try {
      const { EmailService } = await import("./emailService")
      await EmailService.sendPaymentConfirmation(payment)
    } catch (error) {
      logger.error("Error sending payment confirmation email:", error)
      // Don't throw - email failure shouldn't break payment processing
    }
  }

  private static mapMPStatusToPaymentStatus(mpStatus: string): PaymentStatus {
    const statusMap: Record<string, PaymentStatus> = {
      pending: "pending",
      approved: "approved",
      authorized: "approved",
      in_process: "pending",
      in_mediation: "pending",
      rejected: "rejected",
      cancelled: "cancelled",
      refunded: "refunded",
      charged_back: "refunded",
    }

    return statusMap[mpStatus] || "pending"
  }

  private static verifyWebhookSignature(body: any, signature: string): boolean {
    try {
      const secret = process.env.MP_WEBHOOK_SECRET
      if (!secret) {
        logger.warn("MP_WEBHOOK_SECRET not configured")
        return true // Allow in development
      }

      const expectedSignature = crypto.createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex")

      return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
    } catch (error) {
      logger.error("Error verifying webhook signature:", error)
      return false
    }
  }

  static async getPaymentStatus(paymentId: string, em: EntityManager) {
    const payment = await em.findOne(Payment, { id: paymentId }, { populate: ["buyer", "event", "ticketBundles"] })

    if (!payment) {
      throw createError("Payment not found", 404)
    }

    return {
      id: payment.id,
      status: payment.status,
      amountTotal: payment.amountTotal,
      currency: payment.currency,
      event: {
        id: payment.event.id,
        name: payment.event.name,
        eventDate: payment.event.eventDate,
      },
      ticketBundles: payment.ticketBundles.map((bundle) => ({
        id: bundle.id,
        bundleToken: bundle.bundleToken,
        bundleUrl: bundle.bundleUrl,
        ticketType: bundle.ticketType,
        quantity: bundle.quantity,
        remainingTickets: bundle.remainingTickets,
        expiresAt: bundle.expiresAt,
        isExpired: bundle.isExpired,
      })),
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    }
  }

  static async refundPayment(paymentId: string, reason: string, em: EntityManager): Promise<void> {
    try {
      const payment = await em.findOne(Payment, { id: paymentId }, { populate: ["ticketBundles.tickets"] })

      if (!payment) {
        throw createError("Payment not found", 404)
      }

      if (!payment.isRefundable) {
        throw createError("Payment is not refundable", 400)
      }

      // Process refund with Mercado Pago
      if (payment.paymentProviderId) {
        // Note: MP refund implementation would go here
        // await mpPayment.refund({ id: payment.paymentProviderId });
      }

      // Update payment status
      payment.status = "refunded"
      payment.refundedAt = new Date()
      payment.refundReason = reason

      // Mark all tickets as refunded
      for (const bundle of payment.ticketBundles) {
        for (const ticket of bundle.tickets) {
          ticket.status = "refunded"
        }
      }

      await em.flush()

      logger.info("Payment refunded", { paymentId, reason })
    } catch (error) {
      logger.error("Error refunding payment:", error)
      throw error
    }
  }
}
