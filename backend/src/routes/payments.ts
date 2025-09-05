import express from "express"
import { z } from "zod"
import { PaymentService } from "../services/paymentService"
import { authenticateToken, requireOwner } from "../middleware/auth"
import { createError } from "../middleware/errorHandler"
import { TicketType } from "../types"
import { logger } from "../utils/logger"

const router = express.Router()

// Validation schemas
const createPaymentSchema = z.object({
  eventId: z.string().uuid("Invalid event ID"),
  ticketType: z.nativeEnum(TicketType),
  quantity: z.number().int().min(1).max(10),
  buyerEmail: z.string().email("Invalid email format"),
  buyerFirstName: z.string().min(1, "First name is required"),
  buyerLastName: z.string().min(1, "Last name is required"),
  buyerPhone: z.string().optional(),
  rrppToken: z.string().optional(),
})

const refundPaymentSchema = z.object({
  reason: z.string().min(1, "Refund reason is required"),
})

/**
 * @swagger
 * /api/v1/payments/create-preference:
 *   post:
 *     summary: Create Mercado Pago payment preference
 *     tags: [Payments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - eventId
 *               - ticketType
 *               - quantity
 *               - buyerEmail
 *               - buyerFirstName
 *               - buyerLastName
 *             properties:
 *               eventId:
 *                 type: string
 *                 format: uuid
 *               ticketType:
 *                 type: string
 *                 enum: [general, vip]
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 10
 *               buyerEmail:
 *                 type: string
 *                 format: email
 *               buyerFirstName:
 *                 type: string
 *               buyerLastName:
 *                 type: string
 *               buyerPhone:
 *                 type: string
 *               rrppToken:
 *                 type: string
 *     responses:
 *       201:
 *         description: Payment preference created successfully
 *       400:
 *         description: Validation error or business rule violation
 *       404:
 *         description: Event not found
 */
router.post("/create-preference", async (req, res, next) => {
  try {
    const validatedData = createPaymentSchema.parse(req.body)
    const em = req.app.locals.orm.em.fork()

    const result = await PaymentService.createPaymentPreference(validatedData, em)

    res.status(201).json({
      message: "Payment preference created successfully",
      data: result,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(createError(error.errors[0].message, 400))
    }
    next(error)
  }
})

/**
 * @swagger
 * /api/v1/payments/webhook:
 *   post:
 *     summary: Handle Mercado Pago webhook notifications
 *     tags: [Payments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *       401:
 *         description: Invalid webhook signature
 */
router.post("/webhook", async (req, res, next) => {
  try {
    const signature = req.headers["x-signature"] as string
    const em = req.app.locals.orm.em.fork()

    await PaymentService.handleWebhook(req.body, signature, em)

    res.status(200).json({ message: "Webhook processed successfully" })
  } catch (error) {
    logger.error("Webhook processing failed:", error)
    next(error)
  }
})

/**
 * @swagger
 * /api/v1/payments/{paymentId}/status:
 *   get:
 *     summary: Get payment status and details
 *     tags: [Payments]
 *     parameters:
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Payment status retrieved successfully
 *       404:
 *         description: Payment not found
 */
router.get("/:paymentId/status", async (req, res, next) => {
  try {
    const { paymentId } = req.params
    const em = req.app.locals.orm.em.fork()

    const result = await PaymentService.getPaymentStatus(paymentId, em)

    res.json({
      message: "Payment status retrieved successfully",
      data: result,
    })
  } catch (error) {
    next(error)
  }
})

/**
 * @swagger
 * /api/v1/payments/{paymentId}/refund:
 *   post:
 *     summary: Refund a payment (Owner only)
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reason
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment refunded successfully
 *       400:
 *         description: Payment not refundable
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Payment not found
 */
router.post("/:paymentId/refund", authenticateToken, requireOwner, async (req, res, next) => {
  try {
    const { paymentId } = req.params
    const { reason } = refundPaymentSchema.parse(req.body)
    const em = req.app.locals.orm.em.fork()

    await PaymentService.refundPayment(paymentId, reason, em)

    res.json({
      message: "Payment refunded successfully",
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(createError(error.errors[0].message, 400))
    }
    next(error)
  }
})

/**
 * @swagger
 * /api/v1/payments/success:
 *   get:
 *     summary: Handle successful payment redirect
 *     tags: [Payments]
 *     parameters:
 *       - in: query
 *         name: payment_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: collection_id
 *         schema:
 *           type: string
 *       - in: query
 *         name: collection_status
 *         schema:
 *           type: string
 *     responses:
 *       302:
 *         description: Redirect to frontend success page
 */
router.get("/success", async (req, res) => {
  const { payment_id, collection_id, collection_status } = req.query

  logger.info("Payment success callback", {
    paymentId: payment_id,
    collectionId: collection_id,
    status: collection_status,
  })

  // Redirect to frontend success page
  res.redirect(`${process.env.FRONTEND_URL}/payment/success?payment_id=${payment_id}`)
})

/**
 * @swagger
 * /api/v1/payments/failure:
 *   get:
 *     summary: Handle failed payment redirect
 *     tags: [Payments]
 *     parameters:
 *       - in: query
 *         name: payment_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       302:
 *         description: Redirect to frontend failure page
 */
router.get("/failure", async (req, res) => {
  const { payment_id } = req.query

  logger.info("Payment failure callback", { paymentId: payment_id })

  res.redirect(`${process.env.FRONTEND_URL}/payment/failure?payment_id=${payment_id}`)
})

/**
 * @swagger
 * /api/v1/payments/pending:
 *   get:
 *     summary: Handle pending payment redirect
 *     tags: [Payments]
 *     parameters:
 *       - in: query
 *         name: payment_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       302:
 *         description: Redirect to frontend pending page
 */
router.get("/pending", async (req, res) => {
  const { payment_id } = req.query

  logger.info("Payment pending callback", { paymentId: payment_id })

  res.redirect(`${process.env.FRONTEND_URL}/payment/pending?payment_id=${payment_id}`)
})

export default router
