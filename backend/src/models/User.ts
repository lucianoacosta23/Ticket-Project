import { Entity, PrimaryKey, Property, Enum, OneToMany, Collection, BeforeCreate, BeforeUpdate } from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { UserRole } from "../types"
import { Event } from "./Event"
import { Payment } from "./Payment"
import { ScanLog } from "./ScanLog"

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         email:
 *           type: string
 *           format: email
 *         firstName:
 *           type: string
 *         lastName:
 *           type: string
 *         role:
 *           type: string
 *           enum: [owner, rrpp, client, scanner]
 *         phone:
 *           type: string
 *         isActive:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */
@Entity()
export class User {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ unique: true, length: 255 })
  email!: string

  @Property({ length: 255, hidden: true })
  passwordHash!: string

  @Property({ length: 100 })
  firstName!: string

  @Property({ length: 100 })
  lastName!: string

  @Enum(() => UserRole)
  role!: UserRole

  @Property({ length: 20, nullable: true })
  phone?: string

  @Property({ default: true })
  isActive = true

  @Property({ nullable: true, hidden: true })
  passwordResetToken?: string

  @Property({ nullable: true, hidden: true })
  passwordResetExpires?: Date

  @Property({ nullable: true, hidden: true })
  emailVerificationToken?: string

  @Property({ default: false })
  emailVerified = false

  @Property({ nullable: true, hidden: true })
  refreshTokenVersion = 0

  @OneToMany(
    () => Event,
    (event) => event.owner,
  )
  ownedEvents = new Collection<Event>(this)

  @OneToMany(
    () => Payment,
    (payment) => payment.buyer,
  )
  purchases = new Collection<Payment>(this)

  @OneToMany(
    () => ScanLog,
    (scanLog) => scanLog.scannedBy,
  )
  scannedTickets = new Collection<ScanLog>(this)

  @Property()
  createdAt: Date = new Date()

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @BeforeCreate()
  @BeforeUpdate()
  validateData() {
    this.email = this.email.toLowerCase().trim()
    this.firstName = this.firstName.trim()
    this.lastName = this.lastName.trim()

    if (this.phone) {
      this.phone = this.phone.trim()
    }
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`
  }

  toJSON() {
    const {
      passwordHash,
      passwordResetToken,
      passwordResetExpires,
      emailVerificationToken,
      refreshTokenVersion,
      ...rest
    } = this
    return rest
  }
}
