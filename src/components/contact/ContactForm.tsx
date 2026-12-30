import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Send, AlertCircle, Mail, MessageCircle } from "lucide-react";
import { profile, services } from "@/data/profile";
import { useAedRate } from "@/hooks/useAedRate";
import { priceFor } from "@/components/Price";
import { browserRegion, displayCurrency, getGeo, placeName, visitorLocalTime } from "@/lib/visitor";
import { OPEN_TO_WORK } from "@/data/availability";
import { sendMessage } from "@/lib/sendMessage";

const CONTACT_EMAIL = profile.email;

export const topics = [
  { id: "hiring", label: "Hiring / job opportunity" },
  ...services.map((s) => ({ id: s.id, label: s.title })),
  { id: "other", label: "Something else" },
];

const field =
  "w-full px-3.5 py-2.5 rounded-[var(--radius)] border border-input bg-card text-[15px] focus:outline-none focus:border-foreground/60 focus:ring-2 focus:ring-ring/30";

const ContactForm = () => {
  const [params] = useSearchParams();
  const initialTopic = topics.some((t) => t.id === params.get("topic")) ? params.get("topic")! : OPEN_TO_WORK ? "hiring" : "other";
  const [form, setForm] = useState({ name: "", email: "", company: "", topic: initialTopic, message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "unsure" | "failed">("idle");
  const [slow, setSlow] = useState(false);
  const [trap, setTrap] = useState("");
  const fx = useAedRate();

  /**
   * Sent with the message (the note under the form says so): where the visitor is writing
   * from and the price the site showed them, so the reply can quote the right amount.
   */
  const context = () => {
    const g = getGeo();
    const tz = g.tz;
    const region = browserRegion();
    const cur = displayCurrency(tz, g.countryCode);
    const svc = services.find((s) => s.id === form.topic);
    const seen = priceFor(svc?.priceUsd ?? 1, cur, fx.rate, fx.rates, fx.live);
    const location =
      g.source === "ip"
        ? `${[g.city, g.country].filter(Boolean).join(", ")} (${tz}, from IP)${region ? ` · browser region ${region}` : ""}`
        : `${placeName(tz)} (${tz}, from browser)${region ? ` · browser region ${region}` : ""}`;
    const localTime = visitorLocalTime(tz);
    const price = svc ? `${seen.text} ${svc.unit}${seen.cur === "USD" ? "" : ` (set at $${svc.priceUsd})`}` : "";
    // where they are, short, for the subject line: "India · INR"
    const where = (g.source === "ip" && g.country) || region || placeName(tz);
    return {
      // simple field names (no spaces), which FormSubmit passes through reliably
      fields: { location, local_time: localTime, currency: seen.cur, ...(price ? { price_seen: price } : {}) },
      // the same facts at the end of the message itself, so they show in every email client
      block: [
        "",
        "",
        "----",
        `Sent from: ${location}`,
        `Their local time: ${localTime}`,
        `Currency shown on site: ${seen.cur}`,
        ...(price ? [`Price they saw: ${price}`] : []),
      ].join("\n"),
      subjectTag: `${where} · ${seen.cur}`,
    };
  };

  useEffect(() => {
    const t = params.get("topic");
    if (t && topics.some((x) => x.id === t)) setForm((f) => ({ ...f, topic: t }));
  }, [params]);

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setSlow(false);
    const topicLabel = topics.find((t) => t.id === form.topic)?.label ?? form.topic;
    const ctx = context();
    // offer email and WhatsApp when the service is slow, instead of leaving people waiting
    const slowTimer = setTimeout(() => setSlow(true), 6000);
    const result = await sendMessage({
      to: CONTACT_EMAIL,
      name: form.name,
      email: form.email,
      subject: `[${topicLabel}] ${form.name} · ${ctx.subjectTag}`,
      trap,
      fields: { company: form.company, topic: topicLabel, message: form.message + ctx.block, ...ctx.fields },
    });
    clearTimeout(slowTimer);
    setSlow(false);
    setStatus(result);
    // keep everything they typed unless it was really delivered
    if (result === "sent") setForm({ name: "", email: "", company: "", topic: form.topic, message: "" });
  };

  /** the same message by email or WhatsApp, already filled in */
  const otherWays = () => {
    const topicLabel = topics.find((t) => t.id === form.topic)?.label ?? form.topic;
    const from = [form.name, form.company].filter(Boolean).join(", ");
    const text = `${form.message}\n\n${from}\n${form.email}`;
    const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${topicLabel}: ${form.name}`)}&body=${encodeURIComponent(text)}`;
    const chat = `https://wa.me/${profile.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`${topicLabel}\n\n${text}`)}`;
    return (
      <div className="flex flex-wrap gap-2.5 mt-3">
        <a href={mail} className="btn-ghost h-10 px-4 text-[15px]">
          <Mail className="w-4 h-4" /> Send by email
        </a>
        <a href={chat} target="_blank" rel="noopener noreferrer" className="btn-ghost h-10 px-4 text-[15px]">
          <MessageCircle className="w-4 h-4" /> Send on WhatsApp
        </a>
      </div>
    );
  };

  if (status === "sent") {
    return (
      <div className="panel p-6 flex items-start gap-3" role="status">
        <Check className="w-5 h-5 text-ok mt-0.5" />
        <div>
          <div className="font-semibold">Message sent.</div>
          <p className="text-[14.5px] text-muted-foreground mt-1">It went straight to my inbox. I will reply by email.</p>
          <button onClick={() => setStatus("idle")} className="btn-link mt-3 text-[14px]">
            Send another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="relative space-y-5">
      {(status === "failed" || status === "unsure") && (
        <div role="alert" className="text-[15px] border border-bad/30 bg-bad/5 rounded-[var(--radius)] px-4 py-3.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-1 text-bad" />
            <span>
              {status === "failed" ? "Your message was not sent." : "The mail service did not confirm your message, so it may not have arrived."}{" "}
              Everything you typed is still here. The surest way to reach me now:
            </span>
          </div>
          {otherWays()}
        </div>
      )}
      <div>
        <label htmlFor="topic" className="label block mb-1.5">What is this about</label>
        <select id="topic" name="topic" value={form.topic} onChange={set} className={field}>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="name" className="label block mb-1.5">Name</label>
          <input id="name" name="name" value={form.name} onChange={set} className={field} required autoComplete="name" />
        </div>
        <div>
          <label htmlFor="email" className="label block mb-1.5">Email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={set} className={field} required autoComplete="email" />
        </div>
      </div>
      <div>
        <label htmlFor="company" className="label block mb-1.5">
          Company <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <input id="company" name="company" value={form.company} onChange={set} className={field} autoComplete="organization" />
      </div>
      <div>
        <label htmlFor="message" className="label block mb-1.5">Message</label>
        <textarea
          id="message"
          name="message"
          value={form.message}
          onChange={set}
          rows={6}
          className={`${field} resize-y`}
          placeholder={
            form.topic === "hiring"
              ? "Role, team, location and anything else worth knowing."
              : "Where you are now and what you would like to get out of it."
          }
          required
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={status === "sending"} className="btn-primary w-full sm:w-auto disabled:opacity-60">
          <Send className="w-4 h-4" />
          {status === "sending" ? "Sending…" : "Send message"}
        </button>
      </div>
      {status === "sending" && slow && (
        <div aria-live="polite" className="text-[15px] text-muted-foreground">
          Still sending. The mail service is slow right now, so you can keep this page open or use one of these instead.
          {otherWays()}
        </div>
      )}
      {/* a trap for bots: people never see it */}
      <div aria-hidden="true" className="absolute w-px h-px overflow-hidden [clip-path:inset(50%)]">
        <label>
          Leave this empty
          <input tabIndex={-1} autoComplete="off" name="_honey" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
      </div>
      <p className="text-[14px] text-muted-foreground">
        Your approximate location and local time are sent with the message, so I can reply at a good hour and quote the right price.
      </p>
    </form>
  );
};

export default ContactForm;
