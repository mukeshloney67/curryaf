"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { Mascot } from "@/design/brand";
import { Button, Field } from "@/design/ui";
import { api, errorText } from "@/lib/api";

const TOPICS = ["A question", "Feedback", "A bug", "Partnerships"];

/** The contact form: messages land in the admin inbox. */
export function ContactForm() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [err, setErr] = useState<string | null>(null);

  const errs = {
    name: !name.trim() ? "Add your name so we know who to reply to." : "",
    email: !/^\S+@\S+\.\S+$/.test(email) ? "Enter an email like name@example.com." : "",
    msg: msg.trim().length < 10 ? "Write a little more: at least 10 characters." : "",
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (errs.name || errs.email || errs.msg) return;
    setState("sending");
    setErr(null);
    api("/api/contact", { body: { name: name.trim(), contact: email.trim(), topic, message: msg.trim() } })
      .then(() => setState("sent"))
      .catch((e) => {
        setErr(errorText(e));
        setState("idle");
      });
  };

  return (
    <div className="rounded-[32px] bg-white p-6 shadow-lift sm:p-8">
      <AnimatePresence mode="wait" initial={false}>
        {state === "sent" ? (
          <motion.div key="sent" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-3 py-8 text-center">
            <Mascot mood="grin" size={120} bob />
            <p className="display-tight mt-2 text-[32px]">Message sent</p>
            <p className="max-w-[36ch] text-mute">Thanks, {name.trim().split(" ")[0] || "there"}. We read every message and reply by email.</p>
            <Button
              variant="light"
              className="mt-3"
              onClick={() => {
                setState("idle");
                setMsg("");
                setTried(false);
              }}
            >
              Send another
            </Button>
          </motion.div>
        ) : (
          <motion.form key="form" noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">What's it about?</legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <label key={t} className={`inline-flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold ring-2 ring-inset transition ${topic === t ? "bg-night text-white ring-night" : "ring-night/12 hover:ring-night/30"} has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-aura`}>
                    <input type="radio" name="topic" value={t} checked={topic === t} onChange={() => setTopic(t)} className="sr-only" />
                    {t}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} error={tried ? errs.name : ""} />
              <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={tried ? errs.email : ""} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-msg" className="text-sm font-semibold">
                Message
              </label>
              <textarea
                id="contact-msg"
                rows={5}
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                aria-invalid={(tried && !!errs.msg) || undefined}
                aria-describedby={tried && errs.msg ? "contact-msg-e" : undefined}
                className={`w-full resize-y rounded-control bg-white p-4 text-base ring-2 ring-inset outline-none focus:ring-night ${tried && errs.msg ? "ring-bad" : "ring-night/12"}`}
              />
              {tried && errs.msg && (
                <p id="contact-msg-e" className="text-sm font-medium text-bad">
                  {errs.msg}
                </p>
              )}
            </div>
            {err && (
              <p role="alert" className="text-[15px] text-bad">
                {err}
              </p>
            )}
            <Button type="submit" size="lg" disabled={state === "sending"} className="self-start">
              {state === "sending" ? "Sending…" : "Send message"}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
