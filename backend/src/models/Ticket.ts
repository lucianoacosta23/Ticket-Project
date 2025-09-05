import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Collection, Enum, BeforeCreate } from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { TicketType, TicketStatus } from "../types"
import { AuthUtils } from "../utils/auth"
import { Event } from "./Event"
import { TicketBundle } from "./TicketBundle"
import { ScanLog } from "./ScanLog"

/**
 * @swagger
 * components:
 *   schemas:
 *     Ticket:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         ticketToken:
 *           type: string
 *         ticketType:
 *           type: string
 *           enum: [general, vip]
 *         status:
 *           type: string
 *           enum: [pending, active, used, expired, refunded]
 *         attendeeFirstName:
 *           type: string
 *         attendeeLastName:
 *           type: string
 *         attendeeDni:
 *           type: string
 *         attendeeEmail:
 *           type: string
 *         attendeePhone:
 *           type: string
 *         qrCodeUrl:
 *           type: string
 *         usedAt:
 *           type: string
 *           format: date-time
 */
@Entity()
export class Ticket {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ length: 64, unique: true })
  ticketToken!: string // Secure token for QR code

  @Enum(() => TicketType)
  ticketType!: TicketType

  @Enum(() => TicketStatus)
  status: TicketStatus = TicketStatus.PENDING

  @Property({ length: 100 })
  attendeeFirstName!: string

  @Property({ length: 100 })
  attendeeLastName!: string

  @Property({ length: 20 })
  attendeeDni!: string

  @Property({ length: 255 })
  attendeeEmail!: string

  @Property({ length: 20 })
  attendeePhone!: string

  @Property({ length: 500, nullable: true })
  qrCodeUrl?: string // URL to QR code image

  @Property({ nullable: true })
  usedAt?: Date

  @Property({ nullable: true })
  expiresAt?: Date

  @ManyToOne(() => Event)
  event!: Event

  @ManyToOne(() => TicketBundle)
  bundle!: TicketBundle

  @OneToMany(
    () => ScanLog,
    (scanLog) => scanLog.ticket,
  )
  scanLogs = new Collection<ScanLog>(this)

  @Property()
  createdAt: Date = new Date()

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @BeforeCreate()
  generateToken() {
    if (!this.ticketToken) {
      this.ticketToken = AuthUtils.generateSecureToken(64)
    }

    // Set expiration to event scan cutoff time
    if (!this.expiresAt && this.event) {
      this.expiresAt = this.event.scanCutoffTime
    }

    // Activate ticket when created
    if (this.status === TicketStatus.PENDING) {
      this.status = TicketStatus.ACTIVE
    }
  }

  get isExpired(): boolean {
    if (!this.expiresAt) return false
    return new Date() > this.expiresAt
  }

  get isUsable(): boolean {
    return this.status === TicketStatus.ACTIVE && !this.isExpired
  }

  get attendeeFullName(): string {
    return `${this.attendeeFirstName} ${this.attendeeLastName}`
  }

  get ticketUrl(): string {
    return `${process.env.FRONTEND_URL}/ticket/${this.ticketToken}`
  }

  get scanUrl(): string {
    return `${process.env.FRONTEND_URL}/scan/${this.ticketToken}`
  }
}
