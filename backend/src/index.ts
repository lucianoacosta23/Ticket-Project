import "dotenv/config"
import express from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import { MikroORM } from "@mikro-orm/core"
import type { PostgreSqlDriver } from "@mikro-orm/postgresql"
import swaggerUi from "swagger-ui-express"
import swaggerJsdoc from "swagger-jsdoc"

import mikroOrmConfig from "./config/mikro-orm.config"
import { logger } from "./utils/logger"
import { errorHandler } from "./middleware/errorHandler"
import authRoutes from "./routes/auth"
import paymentRoutes from "./routes/payments"
// import eventRoutes from './routes/events';
// import ticketRoutes from './routes/tickets';

const app = express()
const PORT = process.env.PORT || 3001

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
})

// Middleware
app.use(helmet())
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
)
app.use(limiter)
app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true }))

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Ticketing Platform API",
      version: "1.0.0",
      description: "Complete ticketing platform API with QR codes, payments, and multi-role access",
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: ["./src/routes/*.ts", "./src/models/*.ts"],
}

const specs = swaggerJsdoc(swaggerOptions)
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs))

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
  })
})

// API routes
app.use("/api/v1", (req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get("User-Agent"),
  })
  next()
})

app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/payments", paymentRoutes)
// app.use('/api/v1/events', eventRoutes);
// app.use('/api/v1/tickets', ticketRoutes);

// Error handling
app.use(errorHandler)

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    error: "Route not found",
    path: req.originalUrl,
  })
})

async function startServer() {
  try {
    // Initialize MikroORM
    const orm = await MikroORM.init<PostgreSqlDriver>(mikroOrmConfig)

    // Run migrations
    const migrator = orm.getMigrator()
    await migrator.up()

    logger.info("Database connected and migrations applied")

    const { EmailService } = await import("./services/emailService")
    await EmailService.initialize()

    // Make ORM available globally
    app.locals.orm = orm

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`)
      logger.info(`API Documentation available at http://localhost:${PORT}/api-docs`)
      logger.info(`Health check available at http://localhost:${PORT}/health`)
    })
  } catch (error) {
    logger.error("Failed to start server:", error)
    process.exit(1)
  }
}

startServer()

export default app
