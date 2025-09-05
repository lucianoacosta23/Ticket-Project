import type { Request, Response, NextFunction } from "express"
import { AuthUtils } from "../utils/auth"
import { createError } from "./errorHandler"
import type { JWTPayload, UserRole } from "../types"

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload
    }
  }
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = AuthUtils.extractTokenFromHeader(req.headers.authorization)

    if (!token) {
      throw createError("Access token required", 401)
    }

    const decoded = AuthUtils.verifyAccessToken(token)
    req.user = decoded
    next()
  } catch (error) {
    next(createError("Invalid or expired token", 401))
  }
}

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createError("Authentication required", 401))
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(createError("Insufficient permissions", 403))
    }

    next()
  }
}

export const requireOwner = requireRole(["OWNER"])
export const requireRRPP = requireRole(["RRPP"])
export const requireScanner = requireRole(["SCANNER", "OWNER", "RRPP"])
export const requireOwnerOrRRPP = requireRole(["OWNER", "RRPP"])

// Optional authentication - doesn't fail if no token provided
export const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = AuthUtils.extractTokenFromHeader(req.headers.authorization)

    if (token) {
      const decoded = AuthUtils.verifyAccessToken(token)
      req.user = decoded
    }
  } catch (error) {
    // Ignore token errors for optional auth
  }

  next()
}
