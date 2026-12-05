// Minimal Telegram Bot API client over fetch, per the spec (no framework).
const API_BASE = "https://api.telegram.org/bot";

export type TelegramMessage = {
  message_id: number;
  chat: { id: number };
  reply_to_message?: { message_id: number };
  text?: string;
};

export type TelegramUpdate = {
  message?: TelegramMessage;
  callback_query?: {
    id: string;
    from: { id: number };
    data?: string;
    message?: TelegramMessage;
  };
};

async function call<T>(method: string, payload: Record<string, unknown>): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");

  const res = await fetch(`${API_BASE}${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
  if (!data.ok) {
    throw new Error(`Telegram ${method} failed: ${data.description ?? res.status}`);
  }
  return data.result as T;
}

export async function sendMessage(
  chatId: number,
  text: string,
  options: {
    replyToMessageId?: number;
    replyMarkup?: { inline_keyboard: { text: string; callback_data: string }[][] };
  } = {}
): Promise<TelegramMessage> {
  return call<TelegramMessage>("sendMessage", {
    chat_id: chatId,
    text,
    reply_to_message_id: options.replyToMessageId,
    reply_markup: options.replyMarkup,
  });
}

export async function answerCallbackQuery(callbackQueryId: string, text?: string) {
  return call<boolean>("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text,
  });
}

export async function setWebhook(
  url: string,
  secretToken: string
): Promise<boolean> {
  return call<boolean>("setWebhook", {
    url,
    secret_token: secretToken,
    allowed_updates: ["message", "callback_query"],
  });
}
