# Ticketing Platform Backend

A comprehensive ticketing platform backend built with Node.js, Express, TypeScript, and MikroORM.

## Features

- **Multi-role Authentication**: Owner, RRPP, Client, Scanner roles
- **Event Management**: Create events with flyer uploads
- **QR Ticket System**: Secure QR code generation and scanning
- **Payment Integration**: Mercado Pago integration with commission tracking
- **Email Notifications**: Transactional emails for tickets and confirmations
- **API Documentation**: Swagger/OpenAPI documentation
- **Security**: JWT authentication, rate limiting, input validation

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 13+
- Docker & Docker Compose (optional)

### Local Development

1. **Clone and install dependencies:**
   \`\`\`bash
   cd backend
   npm install
   \`\`\`

2. **Set up environment variables:**
   \`\`\`bash
   cp .env.example .env
   # Edit .env with your configuration
   \`\`\`

3. **Start PostgreSQL:**
   \`\`\`bash
   # Option 1: Using Docker
   docker-compose up postgres -d
   
   # Option 2: Local PostgreSQL
   # Make sure PostgreSQL is running and create database
   \`\`\`

4. **Run migrations:**
   \`\`\`bash
   npm run migration:up
   \`\`\`

5. **Start development server:**
   \`\`\`bash
   npm run dev
   \`\`\`

The server will start on http://localhost:3001

### Production Deployment

1. **Build the application:**
   \`\`\`bash
   npm run build
   \`\`\`

2. **Start production server:**
   \`\`\`bash
   npm start
   \`\`\`

### Docker Development

\`\`\`bash
# Start all services
docker-compose up

# Start only database
docker-compose up postgres -d
\`\`\`

## API Documentation

- **Swagger UI**: http://localhost:3001/api-docs
- **Health Check**: http://localhost:3001/health

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run migration:create` - Create new migration
- `npm run migration:up` - Run migrations
- `npm run migration:down` - Rollback migrations
- `npm run seed` - Run database seeders
- `npm test` - Run tests
- `npm run test:coverage` - Run tests with coverage

## Environment Variables

See `.env.example` for all required environment variables.

### Key Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT signing secret
- `MP_ACCESS_TOKEN` - Mercado Pago access token
- `SMTP_*` - Email configuration
- `DEVELOPER_COMMISSION_RATE` - Commission rate (default: 0.10)

## Project Structure

\`\`\`
src/
├── config/          # Configuration files
├── models/          # Database entities
├── routes/          # API routes
├── middleware/      # Express middleware
├── services/        # Business logic
├── utils/           # Utility functions
├── migrations/      # Database migrations
├── seeders/         # Database seeders
└── types/           # TypeScript type definitions
\`\`\`

## Testing

\`\`\`bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
\`\`\`

## Security Features

- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Rate limiting
- Input validation with Zod
- CORS configuration
- Helmet security headers
- Password hashing with bcrypt

## Monitoring & Logging

- Winston logging with file and console transports
- Health check endpoint
- Error tracking and reporting
- Request logging middleware

## License

MIT License
