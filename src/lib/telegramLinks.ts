// Two forms of the same bot start link:
//   web: https://t.me/<bot>?start=<code>  works everywhere, may open in a browser
//   app: tg://resolve?domain=<bot>&start=<code>  opens the Telegram app directly,
//        does nothing on phones without Telegram
// QR codes use the app link; the web link is shown underneath as a backup.
export function botStartLinks(bot: string, code: string) {
  return {
    web: `https://t.me/${bot}?start=${encodeURIComponent(code)}`,
    app: `tg://resolve?domain=${bot}&start=${encodeURIComponent(code)}`,
  };
}
