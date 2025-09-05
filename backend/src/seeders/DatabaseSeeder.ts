import type { EntityManager } from "@mikro-orm/core"
import { Seeder } from "@mikro-orm/seeder"
import { AuthUtils } from "../utils/auth"
import { UserRole, TicketType, PaymentStatus, TicketStatus } from "../types"
import { User, Event, Payment, TicketBundle, Ticket, RRPPLink } from "../models"

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    // Create Owner user
    const owner = new User()
    owner.email = "owner@ticketing.com"
    owner.passwordHash = await AuthUtils.hashPassword("password123")
    owner.firstName = "Juan"
    owner.lastName = "Pérez"
    owner.role = UserRole.OWNER
    owner.phone = "+54 11 1234-5678"
    owner.emailVerified = true
    em.persist(owner)

    // Create RRPP users
    const rrpp1 = new User()
    rrpp1.email = "rrpp1@ticketing.com"
    rrpp1.passwordHash = await AuthUtils.hashPassword("password123")
    rrpp1.firstName = "María"
    rrpp1.lastName = "González"
    rrpp1.role = UserRole.RRPP
    rrpp1.phone = "+54 11 2345-6789"
    rrpp1.emailVerified = true
    em.persist(rrpp1)

    const rrpp2 = new User()
    rrpp2.email = "rrpp2@ticketing.com"
    rrpp2.passwordHash = await AuthUtils.hashPassword("password123")
    rrpp2.firstName = "Carlos"
    rrpp2.lastName = "Rodríguez"
    rrpp2.role = UserRole.RRPP
    rrpp2.phone = "+54 11 3456-7890"
    rrpp2.emailVerified = true
    em.persist(rrpp2)

    // Create Client users
    const client1 = new User()
    client1.email = "client1@ticketing.com"
    client1.passwordHash = await AuthUtils.hashPassword("password123")
    client1.firstName = "Ana"
    client1.lastName = "Martínez"
    client1.role = UserRole.CLIENT
    client1.phone = "+54 11 4567-8901"
    client1.emailVerified = true
    em.persist(client1)

    const client2 = new User()
    client2.email = "client2@ticketing.com"
    client2.passwordHash = await AuthUtils.hashPassword("password123")
    client2.firstName = "Diego"
    client2.lastName = "López"
    client2.role = UserRole.CLIENT
    client2.phone = "+54 11 5678-9012"
    client2.emailVerified = true
    em.persist(client2)

    // Create Scanner user
    const scanner = new User()
    scanner.email = "scanner@ticketing.com"
    scanner.passwordHash = await AuthUtils.hashPassword("password123")
    scanner.firstName = "Luis"
    scanner.lastName = "Fernández"
    scanner.role = UserRole.SCANNER
    scanner.phone = "+54 11 6789-0123"
    scanner.emailVerified = true
    em.persist(scanner)

    await em.flush()

    // Create Events
    const event1 = new Event()
    event1.name = "Noche de Electrónica"
    event1.description = "La mejor música electrónica de Buenos Aires"
    event1.eventDate = new Date("2024-12-31T23:00:00Z")
    event1.scanCutoffTime = new Date("2025-01-01T06:00:00Z")
    event1.location = "Club Niceto, Palermo, Buenos Aires"
    event1.generalPrice = 5000
    event1.vipPrice = 8000
    event1.maxTickets = 500
    event1.owner = owner
    em.persist(event1)

    const event2 = new Event()
    event2.name = "Fiesta de Año Nuevo"
    event2.description = "Celebra el año nuevo con nosotros"
    event2.eventDate = new Date("2024-12-31T22:00:00Z")
    event2.scanCutoffTime = new Date("2025-01-01T05:00:00Z")
    event2.location = "Salón Canning, San Telmo, Buenos Aires"
    event2.generalPrice = 3500
    event2.vipPrice = 6000
    event2.maxTickets = 300
    event2.owner = owner
    em.persist(event2)

    await em.flush()

    // Create RRPP Links
    const rrppLink1 = new RRPPLink()
    rrppLink1.rrppName = "María González"
    rrppLink1.commissionRate = 0.08 // 8%
    rrppLink1.event = event1
    rrppLink1.owner = owner
    rrppLink1.rrpp = rrpp1
    em.persist(rrppLink1)

    const rrppLink2 = new RRPPLink()
    rrppLink2.rrppName = "Carlos Rodríguez"
    rrppLink2.commissionRate = 0.06 // 6%
    rrppLink2.event = event1
    rrppLink2.owner = owner
    rrppLink2.rrpp = rrpp2
    em.persist(rrppLink2)

    const rrppLink3 = new RRPPLink()
    rrppLink3.rrppName = "María González"
    rrppLink3.commissionRate = 0.07 // 7%
    rrppLink3.event = event2
    rrppLink3.owner = owner
    rrppLink3.rrpp = rrpp1
    em.persist(rrppLink3)

    await em.flush()

    // Create Payments
    const payment1 = new Payment()
    payment1.amountBase = 5000
    payment1.status = PaymentStatus.APPROVED
    payment1.rrppCommissionRate = 0.08
    payment1.buyer = client1
    payment1.event = event1
    payment1.rrpp = rrpp1
    payment1.paymentProviderId = "MP_12345678"
    em.persist(payment1)

    const payment2 = new Payment()
    payment2.amountBase = 8000
    payment2.status = PaymentStatus.APPROVED
    payment2.rrppCommissionRate = 0.06
    payment2.buyer = client2
    payment2.event = event1
    payment2.rrpp = rrpp2
    payment2.paymentProviderId = "MP_87654321"
    em.persist(payment2)

    const payment3 = new Payment()
    payment3.amountBase = 3500
    payment3.status = PaymentStatus.PENDING
    payment3.buyer = client1
    payment3.event = event2
    payment3.paymentProviderId = "MP_11223344"
    em.persist(payment3)

    await em.flush()

    // Create Ticket Bundles
    const bundle1 = new TicketBundle()
    bundle1.ticketType = TicketType.GENERAL
    bundle1.quantity = 2
    bundle1.payment = payment1
    em.persist(bundle1)

    const bundle2 = new TicketBundle()
    bundle2.ticketType = TicketType.VIP
    bundle2.quantity = 1
    bundle2.payment = payment2
    em.persist(bundle2)

    const bundle3 = new TicketBundle()
    bundle3.ticketType = TicketType.GENERAL
    bundle3.quantity = 3
    bundle3.payment = payment3
    em.persist(bundle3)

    await em.flush()

    // Create Tickets
    const ticket1 = new Ticket()
    ticket1.ticketType = TicketType.GENERAL
    ticket1.status = TicketStatus.ACTIVE
    ticket1.attendeeFirstName = "Ana"
    ticket1.attendeeLastName = "Martínez"
    ticket1.attendeeDni = "12345678"
    ticket1.attendeeEmail = "ana@example.com"
    ticket1.attendeePhone = "+54 11 1111-1111"
    ticket1.event = event1
    ticket1.bundle = bundle1
    em.persist(ticket1)

    const ticket2 = new Ticket()
    ticket2.ticketType = TicketType.GENERAL
    ticket2.status = TicketStatus.ACTIVE
    ticket2.attendeeFirstName = "Pedro"
    ticket2.attendeeLastName = "García"
    ticket2.attendeeDni = "87654321"
    ticket2.attendeeEmail = "pedro@example.com"
    ticket2.attendeePhone = "+54 11 2222-2222"
    ticket2.event = event1
    ticket2.bundle = bundle1
    em.persist(ticket2)

    const ticket3 = new Ticket()
    ticket3.ticketType = TicketType.VIP
    ticket3.status = TicketStatus.USED
    ticket3.attendeeFirstName = "Diego"
    ticket3.attendeeLastName = "López"
    ticket3.attendeeDni = "11223344"
    ticket3.attendeeEmail = "diego@example.com"
    ticket3.attendeePhone = "+54 11 3333-3333"
    ticket3.usedAt = new Date()
    ticket3.event = event1
    ticket3.bundle = bundle2
    em.persist(ticket3)

    const ticket4 = new Ticket()
    ticket4.ticketType = TicketType.GENERAL
    ticket4.status = TicketStatus.EXPIRED
    ticket4.attendeeFirstName = "Laura"
    ticket4.attendeeLastName = "Sánchez"
    ticket4.attendeeDni = "55667788"
    ticket4.attendeeEmail = "laura@example.com"
    ticket4.attendeePhone = "+54 11 4444-4444"
    ticket4.event = event2
    ticket4.bundle = bundle3
    em.persist(ticket4)

    await em.flush()

    // Update RRPP link statistics
    rrppLink1.clickCount = 25
    rrppLink1.salesCount = 2
    rrppLink1.totalRevenue = 5000

    rrppLink2.clickCount = 18
    rrppLink2.salesCount = 1
    rrppLink2.totalRevenue = 8000

    rrppLink3.clickCount = 12
    rrppLink3.salesCount = 0
    rrppLink3.totalRevenue = 0

    await em.flush()

    console.log("Database seeded successfully!")
    console.log("Test users created:")
    console.log("- Owner: owner@ticketing.com / password123")
    console.log("- RRPP 1: rrpp1@ticketing.com / password123")
    console.log("- RRPP 2: rrpp2@ticketing.com / password123")
    console.log("- Client 1: client1@ticketing.com / password123")
    console.log("- Client 2: client2@ticketing.com / password123")
    console.log("- Scanner: scanner@ticketing.com / password123")
  }
}
