// Load .env the same way Next.js does, so scripts hit the same database as
// the app. Import this before anything that reads process.env.
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
