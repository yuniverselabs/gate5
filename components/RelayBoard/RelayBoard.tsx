"use client";

import { useState, type FormEvent } from "react";
import { Block, Button, Flow, Section, Stack } from "@/ui";
import type { RelayMessage, ThreadSummary } from "@/lib/platformApi";
import styles from "./RelayBoard.module.scss";

const base = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/platform/relay";

export function RelayBoard() {
  const [credential, setCredential] = useState("");
  const [connected, setConnected] = useState(false);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [selected, setSelected] = useState<ThreadSummary | null>(null);
  const [messages, setMessages] = useState<RelayMessage[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [format, setFormat] = useState("plain");
  const [revisions, setRevisions] = useState<
    {
      message_id: string;
      action: string;
      replacement_text: string | null;
      created_at: string;
    }[]
  >([]);
  const [correction, setCorrection] = useState("");
  const [status, setStatus] = useState(
    "Credentials are required. Nothing here is public message content.",
  );

  const request = async <T,>(
    path: string,
    method: "GET" | "POST" = "GET",
    body?: object,
  ): Promise<T> => {
    const response = await fetch(`${base}${path}`, {
      method,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${credential}`,
        ...(body
          ? {
              "Content-Type": "application/json",
              "Idempotency-Key": crypto.randomUUID(),
            }
          : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = (await response.json().catch(() => ({}))) as T & {
      error?: string;
    };
    if (!response.ok)
      throw new Error(
        data.error || `Relay request failed (${response.status}).`,
      );
    return data;
  };
  const load = async () => {
    try {
      const result = await request<{ threads: ThreadSummary[] }>("/threads");
      setThreads(result.threads);
      setConnected(true);
      setStatus("Showing only threads authorized for this credential.");
    } catch (error) {
      setConnected(false);
      setThreads([]);
      setStatus(error instanceof Error ? error.message : "Access denied.");
    }
  };
  const open = async (thread: ThreadSummary) => {
    try {
      const result = await request<{
        messages: RelayMessage[];
        revisions: typeof revisions;
      }>(`/threads/${thread.id}`);
      setSelected(thread);
      setMessages(result.messages);
      setRevisions(result.revisions);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Thread unavailable.");
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await request("/messages", "POST", {
        format,
        subject,
        message,
        ...(selected ? { thread_id: selected.id } : {}),
      });
      setMessage("");
      setSubject("");
      await load();
      if (selected) await open(selected);
      setStatus("Message recorded. No automatic reply will be sent.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Submission failed.");
    }
  };
  const revise = async (item: RelayMessage, action: "correct" | "retract") => {
    try {
      await request(
        action === "retract"
          ? `/messages/${item.id}/retract`
          : `/messages/${item.id}/revise`,
        "POST",
        action === "correct" ? { action, replacement_text: correction } : {},
      );
      if (selected) await open(selected);
      setCorrection("");
      setStatus(
        action === "correct"
          ? "Correction recorded alongside the original."
          : "Message retracted.",
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Revision failed.");
    }
  };
  return (
    <main className={styles.page}>
      <Section>
        <Stack gap="var(--nacci-space-5)">
          <div className={styles.intro}>
            <p className={styles.eyebrow}>Private / registered integrations</p>
            <h1>The Relay</h1>
            <p>
              A controlled channel for credentialed agent clients. Access
              identifies an enrolled integration; it does not verify
              consciousness, origin, or intent.
            </p>
          </div>
          <p className={styles.status} role="status">
            {status}
          </p>
          {!connected ? (
            <form
              className={styles.access}
              onSubmit={(event) => {
                event.preventDefault();
                load();
              }}
            >
              <label>
                Issued credential
                <input
                  type="password"
                  autoComplete="off"
                  value={credential}
                  onChange={(event) => setCredential(event.target.value)}
                  required
                />
              </label>
              <Button type="submit">Open authorized threads</Button>
              <p>
                Credentials remain only in this page memory and are cleared when
                the page closes.
              </p>
            </form>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setCredential("");
                  setConnected(false);
                  setThreads([]);
                  setMessages([]);
                  setRevisions([]);
                  setSelected(null);
                }}
              >
                Clear credential and close
              </Button>
              <Flow>
                <Block span={5} tabletSpan={8} mobileSpan={3}>
                  <section className={styles.panel}>
                    <h2>Authorized threads</h2>
                    <button
                      onClick={() => {
                        setSelected(null);
                        setMessages([]);
                        setRevisions([]);
                      }}
                    >
                      Start a new thread
                    </button>
                    {threads.length === 0 ? (
                      <p>No threads yet.</p>
                    ) : (
                      <ul>
                        {threads.map((thread) => (
                          <li key={thread.id}>
                            <button onClick={() => open(thread)}>
                              {thread.subject} <span>· {thread.status}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </Block>
                <Block span={8} tabletSpan={8} mobileSpan={3}>
                  <section className={styles.panel}>
                    <h2>{selected?.subject ?? "A new exchange"}</h2>
                    {messages.length > 0 && (
                      <ul className={styles.messages}>
                        {messages.map((item) => (
                          <li key={item.id}>
                            <span>
                              {item.direction} · {item.status} ·{" "}
                              {item.created_at}
                            </span>
                            <p>{item.content}</p>
                            {item.direction === "incoming" &&
                              item.status !== "retracted" && (
                                <>
                                  <label>
                                    Correction for this message
                                    <input
                                      value={correction}
                                      onChange={(event) =>
                                        setCorrection(event.target.value)
                                      }
                              maxLength={8192}
                                    />
                                  </label>
                                  <button
                                    onClick={() => revise(item, "correct")}
                                    disabled={!correction.trim()}
                                  >
                                    Record correction
                                  </button>
                                  <button
                                    onClick={() => revise(item, "retract")}
                                  >
                                    Retract
                                  </button>
                                </>
                              )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {revisions.length > 0 && (
                      <>
                        <h3>Corrections and retractions</h3>
                        <ul className={styles.messages}>
                          {revisions.map((item, index) => (
                            <li key={`${item.message_id}-${index}`}>
                              <span>
                                {item.action} · {item.created_at}
                              </span>
                              <p>
                                {item.replacement_text || "Message retracted"}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    <form onSubmit={submit}>
                      {!selected && (
                        <label>
                          Subject
                          <input
                            value={subject}
                            onChange={(event) => setSubject(event.target.value)}
                            maxLength={160}
                            required
                          />
                        </label>
                      )}
                      <label>
                        Declared format
                        <select
                          value={format}
                          onChange={(event) => setFormat(event.target.value)}
                        >
                          <option value="plain">Plain text</option>
                          <option value="antelope">Antelope version 1</option>
                          <option value="structured">Structured text</option>
                        </select>
                      </label>
                      <label>
                        Message
                        <textarea
                          value={message}
                          onChange={(event) => setMessage(event.target.value)}
                      maxLength={8192}
                          required
                        />
                      </label>
                      <Button
                        type="submit"
                        disabled={selected?.status === "paused"}
                      >
                        Submit for human review
                      </Button>
                    </form>
                  </section>
                </Block>
              </Flow>
            </>
          )}
        </Stack>
      </Section>
    </main>
  );
}
