import { Migration } from "@mikro-orm/migrations"

export class Migration20241230000001 extends Migration {
  async up(): Promise<void> {
    // Create users table
    this.addSql(`
      CREATE TABLE "user" (
        "id" uuid NOT NULL,
        "email" varchar(255) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "first_name" varchar(100) NOT NULL,
        "last_name" varchar(100) NOT NULL,
        "role" text CHECK ("role" IN ('owner', 'rrpp', 'client', 'scanner')) NOT NULL,
        "phone" varchar(20) NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "password_reset_token" varchar(255) NULL,
        "password_reset_expires" timestamptz NULL,
        "email_verification_token" varchar(255) NULL,
        "email_verified" boolean NOT NULL DEFAULT false,
        "refresh_token_version" int NOT NULL DEFAULT 0,
        "created_at" timestamptz NOT NULL,
        "updated_at" timestamptz NOT NULL,
        CONSTRAINT "user_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`CREATE UNIQUE INDEX "user_email_unique" ON "user" ("email");`)

    // Create events table
    this.addSql(`
      CREATE TABLE "event" (
        "id" uuid NOT NULL,
        "name" varchar(255) NOT NULL,
        "description" text NULL,
        "event_date" timestamptz NOT NULL,
        "scan_cutoff_time" timestamptz NOT NULL,
        "location" varchar(500) NOT NULL,
        "flyer_url" varchar(500) NULL,
        "general_price" numeric(10,2) NOT NULL,
        "vip_price" numeric(10,2) NOT NULL,
        "max_tickets" int NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "owner_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL,
        "updated_at" timestamptz NOT NULL,
        CONSTRAINT "event_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`
      ALTER TABLE "event" 
      ADD CONSTRAINT "event_owner_id_foreign" 
      FOREIGN KEY ("owner_id") REFERENCES "user" ("id") ON UPDATE CASCADE;
    `)

    // Create payments table
    this.addSql(`
      CREATE TABLE "payment" (
        "id" uuid NOT NULL,
        "payment_provider_id" varchar(255) NULL,
        "status" text CHECK ("status" IN ('pending', 'approved', 'rejected', 'cancelled', 'refunded')) NOT NULL DEFAULT 'pending',
        "amount_total" numeric(10,2) NOT NULL,
        "amount_base" numeric(10,2) NOT NULL,
        "commission_amount" numeric(10,2) NOT NULL,
        "rrpp_commission_rate" numeric(5,4) NOT NULL DEFAULT 0,
        "rrpp_commission_amount" numeric(10,2) NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'ARS',
        "payment_provider_data" jsonb NULL,
        "refunded_at" timestamptz NULL,
        "refund_reason" text NULL,
        "buyer_id" uuid NOT NULL,
        "event_id" uuid NOT NULL,
        "rrpp_id" uuid NULL,
        "created_at" timestamptz NOT NULL,
        "updated_at" timestamptz NOT NULL,
        CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`
      ALTER TABLE "payment" 
      ADD CONSTRAINT "payment_buyer_id_foreign" 
      FOREIGN KEY ("buyer_id") REFERENCES "user" ("id") ON UPDATE CASCADE;
    `)

    this.addSql(`
      ALTER TABLE "payment" 
      ADD CONSTRAINT "payment_event_id_foreign" 
      FOREIGN KEY ("event_id") REFERENCES "event" ("id") ON UPDATE CASCADE;
    `)

    this.addSql(`
      ALTER TABLE "payment" 
      ADD CONSTRAINT "payment_rrpp_id_foreign" 
      FOREIGN KEY ("rrpp_id") REFERENCES "user" ("id") ON UPDATE CASCADE ON DELETE SET NULL;
    `)

    // Create ticket_bundle table
    this.addSql(`
      CREATE TABLE "ticket_bundle" (
        "id" uuid NOT NULL,
        "bundle_token" varchar(64) NOT NULL,
        "ticket_type" text CHECK ("ticket_type" IN ('general', 'vip')) NOT NULL,
        "quantity" int NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "payment_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL,
        "updated_at" timestamptz NOT NULL,
        CONSTRAINT "ticket_bundle_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`CREATE UNIQUE INDEX "ticket_bundle_bundle_token_unique" ON "ticket_bundle" ("bundle_token");`)

    this.addSql(`
      ALTER TABLE "ticket_bundle" 
      ADD CONSTRAINT "ticket_bundle_payment_id_foreign" 
      FOREIGN KEY ("payment_id") REFERENCES "payment" ("id") ON UPDATE CASCADE;
    `)

    // Create tickets table
    this.addSql(`
      CREATE TABLE "ticket" (
        "id" uuid NOT NULL,
        "ticket_token" varchar(64) NOT NULL,
        "ticket_type" text CHECK ("ticket_type" IN ('general', 'vip')) NOT NULL,
        "status" text CHECK ("status" IN ('pending', 'active', 'used', 'expired', 'refunded')) NOT NULL DEFAULT 'pending',
        "attendee_first_name" varchar(100) NOT NULL,
        "attendee_last_name" varchar(100) NOT NULL,
        "attendee_dni" varchar(20) NOT NULL,
        "attendee_email" varchar(255) NOT NULL,
        "attendee_phone" varchar(20) NOT NULL,
        "qr_code_url" varchar(500) NULL,
        "used_at" timestamptz NULL,
        "expires_at" timestamptz NULL,
        "event_id" uuid NOT NULL,
        "bundle_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL,
        "updated_at" timestamptz NOT NULL,
        CONSTRAINT "ticket_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`CREATE UNIQUE INDEX "ticket_ticket_token_unique" ON "ticket" ("ticket_token");`)

    this.addSql(`
      ALTER TABLE "ticket" 
      ADD CONSTRAINT "ticket_event_id_foreign" 
      FOREIGN KEY ("event_id") REFERENCES "event" ("id") ON UPDATE CASCADE;
    `)

    this.addSql(`
      ALTER TABLE "ticket" 
      ADD CONSTRAINT "ticket_bundle_id_foreign" 
      FOREIGN KEY ("bundle_id") REFERENCES "ticket_bundle" ("id") ON UPDATE CASCADE;
    `)

    // Create scan_log table
    this.addSql(`
      CREATE TABLE "scan_log" (
        "id" uuid NOT NULL,
        "scan_result" varchar(20) NOT NULL,
        "ip_address" varchar(45) NULL,
        "user_agent" varchar(500) NULL,
        "device_info" jsonb NULL,
        "location" varchar(500) NULL,
        "notes" text NULL,
        "ticket_id" uuid NOT NULL,
        "scanned_by_id" uuid NOT NULL,
        "scanned_at" timestamptz NOT NULL,
        CONSTRAINT "scan_log_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`
      ALTER TABLE "scan_log" 
      ADD CONSTRAINT "scan_log_ticket_id_foreign" 
      FOREIGN KEY ("ticket_id") REFERENCES "ticket" ("id") ON UPDATE CASCADE;
    `)

    this.addSql(`
      ALTER TABLE "scan_log" 
      ADD CONSTRAINT "scan_log_scanned_by_id_foreign" 
      FOREIGN KEY ("scanned_by_id") REFERENCES "user" ("id") ON UPDATE CASCADE;
    `)

    // Create rrpp_link table
    this.addSql(`
      CREATE TABLE "rrpp_link" (
        "id" uuid NOT NULL,
        "link_token" varchar(32) NOT NULL,
        "rrpp_name" varchar(255) NOT NULL,
        "commission_rate" numeric(5,4) NOT NULL DEFAULT 0.05,
        "is_active" boolean NOT NULL DEFAULT true,
        "click_count" int NOT NULL DEFAULT 0,
        "sales_count" int NOT NULL DEFAULT 0,
        "total_revenue" numeric(10,2) NOT NULL DEFAULT 0,
        "event_id" uuid NOT NULL,
        "owner_id" uuid NOT NULL,
        "rrpp_id" uuid NULL,
        "created_at" timestamptz NOT NULL,
        "updated_at" timestamptz NOT NULL,
        CONSTRAINT "rrpp_link_pkey" PRIMARY KEY ("id")
      );
    `)

    this.addSql(`CREATE UNIQUE INDEX "rrpp_link_link_token_unique" ON "rrpp_link" ("link_token");`)

    this.addSql(`
      ALTER TABLE "rrpp_link" 
      ADD CONSTRAINT "rrpp_link_event_id_foreign" 
      FOREIGN KEY ("event_id") REFERENCES "event" ("id") ON UPDATE CASCADE;
    `)

    this.addSql(`
      ALTER TABLE "rrpp_link" 
      ADD CONSTRAINT "rrpp_link_owner_id_foreign" 
      FOREIGN KEY ("owner_id") REFERENCES "user" ("id") ON UPDATE CASCADE;
    `)

    this.addSql(`
      ALTER TABLE "rrpp_link" 
      ADD CONSTRAINT "rrpp_link_rrpp_id_foreign" 
      FOREIGN KEY ("rrpp_id") REFERENCES "user" ("id") ON UPDATE CASCADE ON DELETE SET NULL;
    `)

    // Create indexes for better performance
    this.addSql(`CREATE INDEX "event_owner_id_index" ON "event" ("owner_id");`)
    this.addSql(`CREATE INDEX "event_event_date_index" ON "event" ("event_date");`)
    this.addSql(`CREATE INDEX "payment_buyer_id_index" ON "payment" ("buyer_id");`)
    this.addSql(`CREATE INDEX "payment_event_id_index" ON "payment" ("event_id");`)
    this.addSql(`CREATE INDEX "payment_status_index" ON "payment" ("status");`)
    this.addSql(`CREATE INDEX "ticket_event_id_index" ON "ticket" ("event_id");`)
    this.addSql(`CREATE INDEX "ticket_status_index" ON "ticket" ("status");`)
    this.addSql(`CREATE INDEX "scan_log_ticket_id_index" ON "scan_log" ("ticket_id");`)
    this.addSql(`CREATE INDEX "scan_log_scanned_at_index" ON "scan_log" ("scanned_at");`)
    this.addSql(`CREATE INDEX "rrpp_link_event_id_index" ON "rrpp_link" ("event_id");`)
  }

  async down(): Promise<void> {
    // Drop tables in reverse order due to foreign key constraints
    this.addSql(`DROP TABLE IF EXISTS "rrpp_link" CASCADE;`)
    this.addSql(`DROP TABLE IF EXISTS "scan_log" CASCADE;`)
    this.addSql(`DROP TABLE IF EXISTS "ticket" CASCADE;`)
    this.addSql(`DROP TABLE IF EXISTS "ticket_bundle" CASCADE;`)
    this.addSql(`DROP TABLE IF EXISTS "payment" CASCADE;`)
    this.addSql(`DROP TABLE IF EXISTS "event" CASCADE;`)
    this.addSql(`DROP TABLE IF EXISTS "user" CASCADE;`)
  }
}
