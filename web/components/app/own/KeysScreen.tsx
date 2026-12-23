"use client";

// Add, unlock or forget your keys. Keys are checked with the provider before they're saved.

import { useId, useState, type FormEvent } from "react";
import { own } from "@/content/own";
import { checkKey, ProviderError } from "@/lib/own/providers";
import { forgetVault, loadVault, open, saveVault, seal, type Keys } from "@/lib/own/vault";
import { Button } from "../ui";
import { Eyebrow, H } from "../screens/Family";
import { Field, inputClass, Page, Problem } from "./fields";

const t = own.keys;
function Safety() {
  return (
    <section className="rounded-2xl border border-line bg-white px-4 py-3.5">
      <h3 className="text-[14.5px] font-semibold text-shadow-grey">{t.safetyTitle}</h3>
      <ul className="mt-1.5 flex list-disc flex-col gap-1.5 pl-4 text-[14px] leading-snug text-body marker:text-smoky-rose">
        {t.safety.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  );
}

export function KeysScreen({ onKeys, view }: { onKeys: (k: Keys) => void; view: "phone" | "desktop" }) {
  const form = useId();
  const [vault, setVault] = useState(loadVault);
  const [claude, setClaude] = useState("");
  const [gemini, setGemini] = useState("");
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState<Keys | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const keys: Keys = { ...(claude.trim() ? { anthropic: claude.trim() } : {}), ...(gemini.trim() ? { google: gemini.trim() } : {}) };
    if (!keys.anthropic && !keys.google) return setProblem(t.needOne);
    if (pass.length < 12) return setProblem(t.short);
    if (pass !== again) return setProblem(t.differ);
    setBusy(true);
    setProblem(null);
    try {
      await Promise.all([keys.anthropic ? checkKey("anthropic", keys.anthropic) : null, keys.google ? checkKey("google", keys.google) : null]);
      if (saveVault(await seal(keys, pass))) onKeys(keys);
      else setUnsaved(keys);
    } catch (err) {
      setProblem(err instanceof ProviderError ? own.errors[err.kind](err.provider) : own.run.failed);
    }
    setBusy(false);
  }

  async function unlock(e: FormEvent) {
    e.preventDefault();
    if (busy || !vault) return;
    setBusy(true);
    setProblem(null);
    const keys = await open(vault, pass);
    setBusy(false);
    if (keys) onKeys(keys);
    else setProblem(t.wrong);
  }

  if (unsaved)
    return (
      <Page view={view} bar={<Button onClick={() => onKeys(unsaved)}>{t.goOn}</Button>}>
        <H>{t.title}</H>
        <Problem>{t.notSaved}</Problem>
      </Page>
    );

  const secret = { type: "password", autoComplete: "off", spellCheck: false, autoCapitalize: "none", className: inputClass } as const;
  return (
    <Page
      view={view}
      bar={
        vault ? (
          <Button type="submit" form={form} disabled={busy || !pass}>
            {busy ? t.unlocking : t.unlock}
          </Button>
        ) : (
          <Button type="submit" form={form} disabled={busy}>
            {busy ? t.saving : t.save}
          </Button>
        )
      }
    >
      <div>
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <div className="mt-1">
          <H>{vault ? t.unlockTitle : t.title}</H>
        </div>
        <p className="mt-2 text-[15.5px] leading-relaxed text-body">{vault ? t.unlockBody : t.body}</p>
      </div>
      {vault ? (
        <form id={form} onSubmit={unlock} className="flex flex-col gap-4">
          <Field label={t.passphrase}>{(p) => <input {...p} {...secret} autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />}</Field>
          {problem ? <Problem>{problem}</Problem> : null}
          <Button
            variant="quiet"
            onClick={() => {
              if (!sure) return setSure(true);
              forgetVault();
              setVault(null);
              setPass("");
              setSure(false);
              setProblem(null);
            }}
          >
            {sure ? t.forgetSure : t.forget}
          </Button>
        </form>
      ) : (
        <form id={form} onSubmit={save} className="flex flex-col gap-4">
          <Field label={t.claude} hint={t.claudeHint}>
            {(p) => <input {...p} {...secret} value={claude} onChange={(e) => setClaude(e.target.value)} />}
          </Field>
          <Field label={t.gemini} hint={t.geminiHint}>
            {(p) => <input {...p} {...secret} value={gemini} onChange={(e) => setGemini(e.target.value)} />}
          </Field>
          <Field label={t.passphrase} hint={t.passphraseHint}>
            {(p) => <input {...p} {...secret} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />}
          </Field>
          <Field label={t.again}>{(p) => <input {...p} {...secret} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />}</Field>
          {problem ? <Problem>{problem}</Problem> : null}
        </form>
      )}
      <Safety />
    </Page>
  );
}
