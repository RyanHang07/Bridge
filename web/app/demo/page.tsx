'use client';

import { useChat } from '@ai-sdk/react';
import { useRef, useState } from 'react';

export default function Home() {
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<FileList | undefined>(undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { messages, sendMessage, status, error } = useChat();

  const busy = status === 'submitted' || status === 'streaming';
  const canSend = !busy && (note.trim().length > 0 || !!files);

  function pickPhoto(list: FileList | null) {
    if (!list || list.length === 0) return;
    setFiles(list);
    setPreview(URL.createObjectURL(list[0]));
  }

  function clearPhoto() {
    setFiles(undefined);
    setPreview(null);
    if (fileInput.current) fileInput.current.value = '';
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    const text = note.trim() || 'Here is a photo of a visit note.';
    sendMessage(files ? { text, files } : { text });
    setNote('');
    clearPhoto();
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Bridge</h1>
        <p className="mt-2 text-lg text-smoky-rose">
          Add a photo of the visit note, or paste its text. Bridge explains what it says in plain words.
        </p>
      </header>

      <form onSubmit={send} className="rounded-2xl border border-line bg-white p-5">
        <input
          ref={fileInput}
          id="photo"
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={e => pickPhoto(e.currentTarget.files)}
        />

        {preview ? (
          <div className="mb-4 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            <img src={preview} alt="Visit note photo to send" className="h-24 w-24 rounded-lg border border-line object-cover" />
            <button
              type="button"
              onClick={clearPhoto}
              className="min-h-tap rounded-xl border-2 border-clay px-5 font-semibold text-clay"
            >
              Remove photo
            </button>
          </div>
        ) : (
          <label
            htmlFor="photo"
            className="mb-4 flex min-h-tap cursor-pointer items-center justify-center rounded-xl border-2 border-clay px-5 text-lg font-semibold text-clay focus-within:outline"
          >
            Add a photo of the note
          </label>
        )}

        <label htmlFor="note" className="mb-2 block font-semibold">
          Or paste the note text
        </label>
        <textarea
          id="note"
          value={note}
          onChange={e => setNote(e.currentTarget.value)}
          rows={6}
          placeholder="A/P: HTN - well controlled. Cont amlodipine 5 mg PO daily..."
          className="w-full rounded-xl border border-line bg-snow p-3 text-base leading-relaxed"
        />

        <button
          type="submit"
          disabled={!canSend}
          className="mt-4 min-h-tap w-full rounded-xl bg-clay px-5 text-lg font-semibold text-white disabled:opacity-40"
        >
          {busy ? 'Reading the note…' : 'Explain this note'}
        </button>
      </form>

      {error && (
        <p className="mt-6 rounded-xl border border-line p-4" role="alert">
          Something went wrong reaching Claude. Check the key in web/.env.local and try again.
        </p>
      )}

      <section aria-live="polite" className="mt-8 space-y-6">
        {messages.map(message => (
          <article key={message.id} className={message.role === 'user' ? 'text-smoky-rose' : ''}>
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-smoky-rose">
              {message.role === 'user' ? 'You sent' : 'Bridge'}
            </h2>
            {message.parts.map((part, i) => {
              switch (part.type) {
                case 'text':
                  return (
                    <div key={`${message.id}-${i}`} className="whitespace-pre-wrap text-lg leading-relaxed">
                      {part.text}
                    </div>
                  );
                case 'file':
                  return part.mediaType.startsWith('image') ? (
                    // eslint-disable-next-line @next/next/no-img-element -- data URL from the upload
                    <img key={`${message.id}-${i}`} src={part.url} alt="Visit note photo" className="mb-2 h-32 rounded-lg border border-line" />
                  ) : null;
              }
            })}
          </article>
        ))}
      </section>
    </main>
  );
}
