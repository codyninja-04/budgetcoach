// Thin wrapper over the Telegram Bot API. We only ever send messages, so this is
// deliberately tiny. Returns true on success so callers can flag reports as sent.
export async function sendTelegramMessage(
  chatId: string,
  text: string
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn('TELEGRAM_BOT_TOKEN not set, skipping Telegram send');
    return false;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      console.error('Telegram send failed', await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error('Telegram send error', err);
    return false;
  }
}
