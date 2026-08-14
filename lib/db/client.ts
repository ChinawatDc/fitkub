import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import { env } from "@/lib/env";
import * as schema from "./schema";

neonConfig.webSocketConstructor = ws;

type AppDb = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  fitkubPool?: Pool;
  fitkubDb?: AppDb;
};

function createPool() {
  return new Pool({
    connectionString: env.databaseUrl,
    max: 1,
  });
}

export function getDb() {
  if (!globalForDb.fitkubPool) {
    globalForDb.fitkubPool = createPool();
  }
  if (!globalForDb.fitkubDb) {
    globalForDb.fitkubDb = drizzle(globalForDb.fitkubPool, { schema });
  }
  return globalForDb.fitkubDb;
}

export type Db = ReturnType<typeof getDb>;
