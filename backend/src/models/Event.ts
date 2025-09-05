import {
  Entity,
  PrimaryKey,
  Property,
  ManyToOne,
  OneToMany,
  Collection,
  BeforeCreate,
  BeforeUpdate,
} from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { User } from "./User"
import { Ticket } from "./Ticket"
import { Payment } from "./Payment"
import { RRPPLink } from "./RRPPLink"

/**
 * @swagger
 * components:
 *   schemas:
 *     Event:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         eventDate:
 *           type: string
 *           format: date-time
 *         scanCutoffTime:
 *           type: string
 *           format: date-time
 *         location:
 *           type: string
 *         flyerUrl:
 *           type: string
 *         generalPrice:
 *           type: number
 *         vipPrice:
 *           type: number
 *         maxTickets:
 *           type: integer
 *         isActive:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 */
@Entity()
export class Event {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ length: 255 })
  name!: string

  @Property({ type: "text", nullable: true })
  description?: string

  @Property()
  eventDate!: Date

  @Property()
  scanCutoffTime!: Date

  @Property({ length: 500 })
  location!: string

  @Property({ length: 500, nullable: true })
  flyerUrl?: string

  @Property({ type: "decimal", precision: 10, scale: 2 })
  generalPrice!: number

  @Property({ type: "decimal", precision: 10, scale: 2 })
  vipPrice!: number

  @Property({ nullable: true })
  maxTickets?: number

  @Property({ default: true })
  isActive = true

  @ManyToOne(() => User)
  owner!: User

  @OneToMany(
    () => Ticket,
    (ticket) => ticket.event,
  )
  tickets = new Collection<Ticket>(this)

  @OneToMany(
    () => Payment,
    (payment) => payment.event,
  )
  payments = new Collection<Payment>(this)

  @OneToMany(
    () => RRPPLink,
    (rrppLink) => rrppLink.event,
  )
  rrppLinks = new Collection<RRPPLink>(this)

  @Property()
  createdAt: Date = new Date()

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @BeforeCreate()
  @BeforeUpdate()
  validateData() {
    this.name = this.name.trim()
    this.location = this.location.trim()

    if (this.description) {
      this.description = this.description.trim()
    }

    // Ensure scan cutoff is after event date
    if (this.scanCutoffTime <= this.eventDate) {
      throw new Error("Scan cutoff time must be after event date")
    }
  }

  get isExpired(): boolean {
    return new Date() > this.scanCutoffTime
  }

  get ticketsSold(): number {
    return this.tickets.filter((ticket) => ticket.status !== "refunded").length
  }

  get availableTickets(): number {
    if (!this.maxTickets) return Number.POSITIVE_INFINITY
    return Math.max(0, this.maxTickets - this.ticketsSold)
  }
}
