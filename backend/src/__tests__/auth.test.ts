import request from "supertest"
import app from "../index"
import { AuthUtils } from "../utils/auth"
import { UserRole } from "../types"

describe("Authentication", () => {
  describe("AuthUtils", () => {
    describe("password hashing", () => {
      it("should hash password correctly", async () => {
        const password = "testpassword123"
        const hashed = await AuthUtils.hashPassword(password)

        expect(hashed).not.toBe(password)
        expect(hashed.length).toBeGreaterThan(50)
      })

      it("should verify password correctly", async () => {
        const password = "testpassword123"
        const hashed = await AuthUtils.hashPassword(password)

        const isValid = await AuthUtils.comparePassword(password, hashed)
        const isInvalid = await AuthUtils.comparePassword("wrongpassword", hashed)

        expect(isValid).toBe(true)
        expect(isInvalid).toBe(false)
      })
    })

    describe("JWT tokens", () => {
      const payload = {
        userId: "123",
        email: "test@example.com",
        role: UserRole.OWNER,
      }

      it("should generate and verify access token", () => {
        const token = AuthUtils.generateAccessToken(payload)
        const decoded = AuthUtils.verifyAccessToken(token)

        expect(decoded.userId).toBe(payload.userId)
        expect(decoded.email).toBe(payload.email)
        expect(decoded.role).toBe(payload.role)
      })

      it("should generate and verify refresh token", () => {
        const token = AuthUtils.generateRefreshToken(payload)
        const decoded = AuthUtils.verifyRefreshToken(token)

        expect(decoded.userId).toBe(payload.userId)
        expect(decoded.email).toBe(payload.email)
        expect(decoded.role).toBe(payload.role)
      })

      it("should throw error for invalid token", () => {
        expect(() => {
          AuthUtils.verifyAccessToken("invalid-token")
        }).toThrow("Invalid or expired access token")
      })
    })

    describe("token extraction", () => {
      it("should extract token from Bearer header", () => {
        const token = "abc123"
        const header = `Bearer ${token}`

        const extracted = AuthUtils.extractTokenFromHeader(header)
        expect(extracted).toBe(token)
      })

      it("should return null for invalid header", () => {
        expect(AuthUtils.extractTokenFromHeader("Invalid header")).toBeNull()
        expect(AuthUtils.extractTokenFromHeader(undefined)).toBeNull()
      })
    })

    describe("secure token generation", () => {
      it("should generate secure token of correct length", () => {
        const token = AuthUtils.generateSecureToken(32)
        expect(token.length).toBe(32)
        expect(token).toMatch(/^[A-Za-z0-9]+$/)
      })

      it("should generate different tokens each time", () => {
        const token1 = AuthUtils.generateSecureToken()
        const token2 = AuthUtils.generateSecureToken()
        expect(token1).not.toBe(token2)
      })
    })
  })

  describe("Auth Routes", () => {
    // Note: These tests will be implemented once User model is created
    describe("POST /api/v1/auth/register", () => {
      it.skip("should register new user successfully", async () => {
        const userData = {
          email: "test@example.com",
          password: "password123",
          firstName: "John",
          lastName: "Doe",
          role: UserRole.OWNER,
        }

        const response = await request(app).post("/api/v1/auth/register").send(userData).expect(201)

        expect(response.body.message).toBe("User registered successfully")
        expect(response.body.data.user.email).toBe(userData.email)
        expect(response.body.data.accessToken).toBeDefined()
        expect(response.body.data.refreshToken).toBeDefined()
      })

      it("should validate required fields", async () => {
        const response = await request(app).post("/api/v1/auth/register").send({}).expect(400)

        expect(response.body.error).toContain("email")
      })
    })

    describe("POST /api/v1/auth/login", () => {
      it.skip("should login user successfully", async () => {
        // This test will be implemented once User model is created
      })

      it("should validate login fields", async () => {
        const response = await request(app).post("/api/v1/auth/login").send({}).expect(400)

        expect(response.body.error).toContain("email")
      })
    })
  })
})
