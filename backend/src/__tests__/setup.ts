import { MikroORM } from "@mikro-orm/core"
import type { PostgreSqlDriver } from "@mikro-orm/postgresql"
import mikroOrmConfig from "../config/mikro-orm.config"

let orm: MikroORM<PostgreSqlDriver>

const beforeAll = async () => {
  // Use test database
  const testConfig = {
    ...mikroOrmConfig,
    dbName: "ticketing_test",
    debug: false,
  }

  orm = await MikroORM.init<PostgreSqlDriver>(testConfig)

  // Run migrations
  const migrator = orm.getMigrator()
  await migrator.up()
}

const afterAll = async () => {
  await orm.close()
}

const beforeEach = async () => {
  // Clear database before each test
  const em = orm.em.fork()
  await em.execute("TRUNCATE TABLE users, events, tickets, payments RESTART IDENTITY CASCADE")
}

export { orm, beforeAll, afterAll, beforeEach }
