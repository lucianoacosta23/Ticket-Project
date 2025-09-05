import { Entity, PrimaryKey, Property, ManyToOne, BeforeCreate } from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { AuthUtils } from "../utils/auth"
import { Event } from "./Event"
import { User } from "./User"

/**
 * @swagger
 * components:
 *   schemas:
 *     RRPPLink:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         linkToken:
 *           type: string
 *         rrppName:
 *           type: string
 *         commissionRate:
 *           type: number
 *         isActive:
 *           type: boolean
 *         clickCount:
 *           type: integer
 *         salesCount:
 *           type: integer
 *         totalRevenue:
 *           type: number
 */
@Entity()
export class RRPPLink {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ length: 32, unique: true })
  linkToken!: string // Unique token for the RRPP link

  @Property({ length: 255 })
  rrppName!: string // Name of the RRPP/promoter

  @Property({ type: "decimal", precision: 5, scale: 4, default: 0.05 })
  commissionRate = 0.05 // 5% default commission rate

  @Property({ default: true })
  isActive = true

  @Property({ default: 0 })
  clickCount = 0

  @Property({ default: 0 })
  salesCount = 0

  @Property({ type: "decimal", precision: 10, scale: 2, default: 0 })
  totalRevenue = 0

  @ManyToOne(() => Event)
  event!: Event

  @ManyToOne(() => User)
  owner!: User // Event owner who created this link

  @ManyToOne(() => User, { nullable: true })
  rrpp?: User // RRPP user if they have an account

  @Property()
  createdAt: Date = new Date()

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date()

  @BeforeCreate()
  generateToken() {
    if (!this.linkToken) {
      this.linkToken = AuthUtils.generateSecureToken(32)
    }
  }

  get linkUrl(): string {
    return `${process.env.FRONTEND_URL}/event/${this.event.id}?rrpp=${this.linkToken}`
  }

  get totalCommissionEarned(): number {
    return this.totalRevenue * this.commissionRate
  }

  incrementClick() {
    this.clickCount++
  }

  recordSale(amount: number) {
    this.salesCount++
    this.totalRevenue += amount
  }
}
