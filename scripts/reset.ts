import "./load-env";
import readline from "node:readline/promises";
import { cleanSeed } from "../src/db/seed";

// Wipes every table and re-seeds. Asks first unless run with --yes.
async function main() {
  const target = process.env.DATABASE_URL
    ? `Turso (${new URL(process.env.DATABASE_URL).host})`
    : "local file data/app.db";

  if (!process.argv.includes("--yes")) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(
      `This deletes ALL data in ${target} and re-seeds it. Type RESET to continue: `
    );
    rl.close();
    if (answer.trim() !== "RESET") {
      console.log("Cancelled.");
      return;
    }
  }

  await cleanSeed();
  console.log(`Clean seed done on ${target}.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
