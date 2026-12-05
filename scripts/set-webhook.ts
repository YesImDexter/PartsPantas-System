import "./load-env";
import { setWebhook } from "../src/lib/telegram";

// Registers the public webhook with Telegram. Run after deploy with
// APP_URL and TELEGRAM_WEBHOOK_SECRET set in the environment.
async function main() {
  const appUrl = process.env.APP_URL;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!appUrl) throw new Error("APP_URL is not set");
  if (!secret) throw new Error("TELEGRAM_WEBHOOK_SECRET is not set");

  await setWebhook(`${appUrl}/api/telegram`, secret);
  console.log(`Webhook set to ${appUrl}/api/telegram`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
