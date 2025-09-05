import { Entity, PrimaryKey, Property, ManyToOne } from "@mikro-orm/core"
import { v4 as uuid } from "uuid"
import { Ticket } from "./Ticket"
import { User } from "./User"

/**
 * @swagger
 * components:
 *   schemas:
 *     ScanLog:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         scanResult:
 *           type: string
 *           enum: [success, expired, used, invalid]
 *         ipAddress:
 *           type: string
 *         userAgent:
 *           type: string
 *         deviceInfo:
 *           type: string
 *         location:
 *           type: string
 *         scannedAt:
 *           type: string
 *           format: date-time
 */
@Entity()
export class ScanLog {
  @PrimaryKey({ type: "uuid" })
  id: string = uuid()

  @Property({ length: 20 })
  scanResult!: "success" | "expired" | "used" | "invalid" | "error"

  @Property({ length: 45, nullable: true })
  ipAddress?: string

  @Property({ length: 500, nullable: true })
  userAgent?: string

  @Property({ type: "json", nullable: true })
  deviceInfo?: any

  @Property({ length: 500, nullable: true })
  location?: string // GPS coordinates or venue location

  @Property({ type: "text", nullable: true })
  notes?: string

  @ManyToOne(() => Ticket)
  ticket!: Ticket

  @ManyToOne(() => User)
  scannedBy!: User

  @Property()
  scannedAt: Date = new Date()

  get isSuccessfulScan(): boolean {
    return this.scanResult === "success"
  }
}
