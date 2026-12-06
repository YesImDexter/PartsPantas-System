import "./load-env";
import { seed } from "../src/db/seed";

async function main() {
  const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. Add the Supabase URLs to .env first.");
    process.exit(1);
  }
  await seed();
  console.log(`Seed done on Supabase (${new URL(url).host}).`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
