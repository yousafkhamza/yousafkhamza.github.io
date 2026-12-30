/**
 * Delivers the contact form. The site has no server, so a form service forwards
 * the message to the inbox. Paste a Web3Forms access key here to use Web3Forms
 * (the key is meant to be public: it can only send mail to its owner). While it
 * is empty, messages go through FormSubmit.
 */
export const WEB3FORMS_KEY = "";

/** stop waiting after this long; FormSubmit alone can need 20 to 40 seconds */
export const GIVE_UP_MS = 45_000;

export interface OutgoingMessage {
  to: string;
  name: string;
  email: string;
  subject: string;
  /** filled only by bots; the form services drop the message when it has a value */
  trap: string;
  fields: Record<string, string>;
}

/** sent = the service confirmed it. unsure = it may have arrived. failed = it did not. */
export type SendResult = "sent" | "unsure" | "failed";

export const sendMessage = async (m: OutgoingMessage): Promise<SendResult> => {
  const [url, body] = WEB3FORMS_KEY
    ? [
        "https://api.web3forms.com/submit",
        { access_key: WEB3FORMS_KEY, name: m.name, email: m.email, replyto: m.email, from_name: "Portfolio site", subject: m.subject, ...(m.trap ? { botcheck: m.trap } : {}), ...m.fields },
      ]
    : [
        `https://formsubmit.co/ajax/${m.to}`,
        { name: m.name, email: m.email, _replyto: m.email, _subject: m.subject, _template: "table", _captcha: "false", _honey: m.trap, ...m.fields },
      ];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), GIVE_UP_MS);
  try {
    const res = await fetch(url as string, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return "failed";
    const text = await res.text();
    let success: unknown;
    try {
      success = JSON.parse(text)?.success;
    } catch {
      return "unsure"; // a web page or an empty reply is not a confirmation
    }
    if (String(success) === "true") return "sent";
    return String(success) === "false" ? "failed" : "unsure";
  } catch {
    return ctrl.signal.aborted ? "unsure" : "failed";
  } finally {
    clearTimeout(timer);
  }
};
