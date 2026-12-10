'use client';

import { useState } from 'react';
import type { ChatResponse } from '@quarry/contracts';

export function ChatPanel({ llmConfigured }: { llmConfigured: boolean }) {
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text || pending) return;

    setPending(true);
    setError(null);
    setReply(null);

    try {
      const response = await fetch('/backend/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string | string[];
        } | null;
        const detail = Array.isArray(body?.message)
          ? body?.message.join(', ')
          : body?.message;
        throw new Error(detail || `Request failed (${response.status})`);
      }

      setReply((await response.json()) as ChatResponse);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Request failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="chat-heading" className="panel">
      <div className="panel-head">
        <h2 id="chat-heading">Ask the quarry</h2>
        <span className="badge" data-state={llmConfigured ? 'ok' : 'degraded'}>
          {llmConfigured ? 'configured' : 'set OPENCODE_API_KEY'}
        </span>
      </div>

      <form onSubmit={submit} className="chat-form">
        <label className="visually-hidden" htmlFor="chat-message">
          Message
        </label>
        <textarea
          id="chat-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask the model something. Retrieval over indexed code lands next."          rows={4}
          maxLength={8_000}
        />
        <button type="submit" disabled={pending || !message.trim()}>
          {pending ? 'Thinking…' : 'Send'}
        </button>
      </form>

      {error ? <p className="error">{error}</p> : null}

      {reply ? (
        <div className="reply">
          <p>{reply.text}</p>
          <p className="meta">
            {reply.model}
            {reply.usage
              ? ` · ${reply.usage.input} in / ${reply.usage.output} out`
              : ''}
          </p>
        </div>
      ) : null}
    </section>
  );
}
