import type { Options } from "@mikro-orm/core"
import type { PostgreSqlDriver } from "@mikro-orm/postgresql"
import { TsMorphMetadataProvider } from "@mikro-orm/reflection"

const config: Options<PostgreSqlDriver> = {
  type: "postgresql",
  clientUrl: process.env.DATABASE_URL,
  entities: ["dist/models/*.js"],
  entitiesTs: ["src/models/*.ts"],
  migrations: {
    path: "dist/migrations",
    pathTs: "src/migrations",
    glob: "!(*.d).{js,ts}",
  },
  seeder: {
    path: "dist/seeders",
    pathTs: "src/seeders",
    glob: "!(*.d).{js,ts}",
  },
  metadataProvider: TsMorphMetadataProvider,
  debug: process.env.NODE_ENV === "development",
  allowGlobalContext: true,
}

export default config
