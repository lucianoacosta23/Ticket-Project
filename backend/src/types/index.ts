export enum UserRole {
  OWNER = "owner",
  RRPP = "rrpp",
  CLIENT = "client",
  SCANNER = "scanner",
}

export enum TicketType {
  GENERAL = "general",
  VIP = "vip",
}

export enum TicketStatus {
  PENDING = "pending",
  ACTIVE = "active",
  USED = "used",
  EXPIRED = "expired",
  REFUNDED = "refunded",
}

export enum PaymentStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
  CANCELLED = "cancelled",
  REFUNDED = "refunded",
}

export interface JWTPayload {
  userId: string
  email: string
  role: UserRole
  iat?: number
  exp?: number
}

export interface RefreshTokenPayload extends JWTPayload {
  tokenVersion?: number
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  phone?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface PasswordResetToken {
  token: string
  userId: string
  expiresAt: Date
  used: boolean
}

export interface TicketPurchaseData {
  firstName: string
  lastName: string
  dni: string
  email: string
  phone: string
}

export interface PaymentWebhookData {
  id: string
  live_mode: boolean
  type: string
  date_created: string
  application_id: string
  user_id: string
  version: string
  api_version: string
  action: string
  data: {
    id: string
  }
}
