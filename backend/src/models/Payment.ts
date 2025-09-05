import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Collection, Enum, BeforeCreate } from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { PaymentStatus } from "../types"
import { User } from "./User"
import { Event } from "./Event"
import { TicketBundle } from "./TicketBundle"

/**
 * @swagger
 * components:
 *   schemas:
 *     Payment:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         paymentProviderId:
 *           type: string
 *         status:
 *           type: string
 *           enum: [pending, approved, rejected, cancelled, refunded]
 *         amountTotal:
 *           type: number
 *         amountBase:
 *           type: number
 *         commissionAmount:
 *           type: number
 *         currency:
 *           type: string
 *         rrppCommissionRate:
 *           type: number
 */
@Entity()
export class Payment {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ length: 255, nullable: true })
  paymentProviderId?: string // Mercado Pago payment ID

  @Enum(() => PaymentStatus)
  status: PaymentStatus = PaymentStatus.PENDING

  @Property({ type: "decimal", precision: 10, scale: 2 })
  amountTotal!: number // Total amount paid by customer

  @Property({ type: "decimal", precision: 10, scale: 2 })
  amountBase!: number // Base amount (without developer commission)

  @Property({ type: "decimal", precision: 10, scale: 2 })
  commissionAmount!: number // Developer commission (10%)

  @Property({ type: "decimal", precision: 10, scale: 4, default: 0 })
  rrppCommissionRate = 0 // RRPP commission rate (if applicable)

  @Property({ type: "decimal", precision: 10, scale: 2, default: 0 })
  rrppCommissionAmount = 0 // RRPP commission amount

  @Property({ length: 3, default: "ARS" })
  currency = "ARS"

  @Property({ type: "json", nullable: true })
  paymentProviderData?: any // Store Mercado Pago response data

  @Property({ nullable: true })
  refundedAt?: Date

  @Property({ type: "text", nullable: true })
  refundReason?: string

  @ManyToOne(() => User)
  buyer!: User

  @ManyToOne(() => Event)
  event!: Event

  @ManyToOne(() => User, { nullable: true })
  rrpp?: User // RRPP who gets commission (if purchase through RRPP link)

  @OneToMany(
    () => TicketBundle,
    (bundle) => bundle.payment,
  )
  ticketBundles = new Collection<TicketBundle>(this)

  @Property()
  createdAt: Date = new Date()

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @BeforeCreate()
  calculateCommissions() {
    // Calculate developer commission (10%)
    const developerCommissionRate = Number.parseFloat(process.env.DEVELOPER_COMMISSION_RATE || "0.10")
    this.commissionAmount = this.amountBase * developerCommissionRate
    this.amountTotal = this.amountBase + this.commissionAmount

    // Calculate RRPP commission if applicable
    if (this.rrpp && this.rrppCommissionRate > 0) {
      this.rrppCommissionAmount = this.amountBase * this.rrppCommissionRate
    }
  }

  get netAmountForOwner(): number {
    return this.amountBase - this.rrppCommissionAmount
  }

  get isRefundable(): boolean {
    return this.status === PaymentStatus.APPROVED && !this.refundedAt
  }
}
