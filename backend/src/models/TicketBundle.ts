import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Collection, BeforeCreate } from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { AuthUtils } from "../utils/auth"
import { Payment } from "./Payment"
import { Ticket } from "./Ticket"
import type { TicketType } from "../types"

/**
 * @swagger
 * components:
 *   schemas:
 *     TicketBundle:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         bundleToken:
 *           type: string
 *         ticketType:
 *           type: string
 *           enum: [general, vip]
 *         quantity:
 *           type: integer
 *         expiresAt:
 *           type: string
 *           format: date-time
 *         isExpired:
 *           type: boolean
 */
@Entity()
export class TicketBundle {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ length: 64, unique: true })
  bundleToken!: string // Secure token for accessing bundle

  @Property()
  ticketType!: TicketType

  @Property()
  quantity!: number // Number of tickets in this bundle

  @Property()
  expiresAt!: Date // Bundle expires after X hours/days

  @ManyToOne(() => Payment)
  payment!: Payment

  @OneToMany(
    () => Ticket,
    (ticket) => ticket.bundle,
  )
  tickets = new Collection<Ticket>(this)

  @Property()
  createdAt: Date = new Date()

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @BeforeCreate()
  generateToken() {
    if (!this.bundleToken) {
      this.bundleToken = AuthUtils.generateSecureToken(64)
    }

    if (!this.expiresAt) {
      // Bundle expires 48 hours after creation
      this.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000)
    }
  }

  get isExpired(): boolean {
    return new Date() > this.expiresAt
  }

  get remainingTickets(): number {
    return this.quantity - this.tickets.length
  }

  get bundleUrl(): string {
    return `${process.env.FRONTEND_URL}/bundle/${this.bundleToken}`
  }
}
