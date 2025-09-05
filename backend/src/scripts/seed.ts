import "dotenv/config"
import { MikroORM } from "@mikro-orm/core"
import type { PostgreSqlDriver } from "@mikro-orm/postgresql"
import mikroOrmConfig from "../config/mikro-orm.config"
import { DatabaseSeeder } from "../seeders/DatabaseSeeder"

async function runSeeder() {
  try {
    const orm = await MikroORM.init<PostgreSqlDriver>(mikroOrmConfig)

    // Run migrations first
    const migrator = orm.getMigrator()
    await migrator.up()

    // Run seeder
    const seeder = orm.getSeeder()
    await seeder.seed(DatabaseSeeder)

    await orm.close()
    console.log("Seeding completed successfully!")
  } catch (error) {
    console.error("Seeding failed:", error)
    process.exit(1)
  }
}

runSeeder()
