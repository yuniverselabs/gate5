"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { Block, Button, Cluster, Flow, Section, Stack } from "@/ui";
import {
  platformRequest,
  type CapabilityName,
  type Controls,
  type Dashboard,
  type Operator,
  type PrivateArtwork,
  type RelayMessage,
  type ResponseDraft,
  type ThreadSummary,
  type Translation,
} from "@/lib/platformApi";
import { decode, encode } from "@/lib/antelope";
import { MessageConstellation } from "@/components/MessageConstellation/MessageConstellation";
import type { ConstellationRevision } from "@/lib/messageConstellation";
import styles from "./ObservatoryPlatform.module.scss";

type View =
  | "signals"
  | "translator"
  | "artwork"
  | "system"
  | "agents"
  | "invitations"
  | "settings";
type Agent = {
  id: string;
  display_name: string;
  status: string;
  scopes_json: string;
  rate_limit_per_minute: number;
  rate_limit_per_hour: number;
  rate_limit_per_day: number;
  max_active_threads: number;
  messages_last_24h: number;
};
type Invitation = {
  id: string;
  label: string;
  scopes_json: string;
  expires_at: string;
  max_uses: number;
  uses: number;
  status: string;
  created_at: string;
  used_at: string | null;
};

const capabilityLabels: Record<CapabilityName, string> = {
  relay_enabled: "Relay",
  new_agent_invites_enabled: "Agent invitations",
  agent_read_enabled: "Agent read access",
  agent_write_enabled: "Agent message submission",
  translator_enabled: "Translator",
  ai_interpretation_enabled: "AI interpretation",
  outbound_replies_enabled: "Outbound responses",
  public_agent_art_enabled: "Public agent artwork",
};
const sensitive = new Set<CapabilityName>([
  "relay_enabled",
  "new_agent_invites_enabled",
  "agent_read_enabled",
  "agent_write_enabled",
  "ai_interpretation_enabled",
  "outbound_replies_enabled",
  "public_agent_art_enabled",
]);
const scopeOptions = [
  "relay:write",
  "relay:read-own",
  "relay:read-approved",
  "translator:submit",
] as const;
const operationalLabels = {
  relay_paused: "Relay ingestion pause",
  outbound_paused: "Outbound delivery pause",
  models_paused: "Optional model processing pause",
  publication_paused: "Gallery publication pause",
  maintenance_mode: "Maintenance mode",
} as const;
const routeFor: Record<View, string> = {
  signals: "/observatory/",
  translator: "/observatory/translator/",
  artwork: "/observatory/artwork/",
  system: "/observatory/system/",
  agents: "/observatory/agents/",
  invitations: "/observatory/invitations/",
  settings: "/observatory/settings/",
};

export function ObservatoryPlatform({
  initialView = "signals",
}: {
  initialView?: View;
}) {
  const [operator, setOperator] = useState<Operator | null>(null);
  const [csrf, setCsrf] = useState("");
  const [status, setStatus] = useState("Checking private access…");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [view, setView] = useState<View>(initialView);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [controls, setControls] = useState<Controls | null>(null);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [selected, setSelected] = useState<ThreadSummary | null>(null);
  const [messages, setMessages] = useState<RelayMessage[]>([]);
  const [responseDrafts, setResponseDrafts] = useState<ResponseDraft[]>([]);
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [revisions, setRevisions] = useState<ConstellationRevision[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [members, setMembers] = useState<
    { id: string; username: string; role: string; active: number }[]
  >([]);
  const [auditEvents, setAuditEvents] = useState<
    {
      id: string;
      action: string;
      actor_type: string;
      details_json: string;
      created_at: string;
    }[]
  >([]);
  const [artEvents, setArtEvents] = useState<
    {
      id: string;
      kind: string;
      message_id: string;
      message_status: string;
      public_approved: number;
      created_at: string;
    }[]
  >([]);
  const [artworks, setArtworks] = useState<PrivateArtwork[]>([]);
  const [oneTimeSecret, setOneTimeSecret] = useState("");
  const [newMemberPassword, setNewMemberPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [replacementPassword, setReplacementPassword] = useState("");
  const [draft, setDraft] = useState("");
  const [decoded, setDecoded] = useState("");
  const [interpretation, setInterpretation] = useState("");
  const [receipt, setReceipt] = useState("");
  const [codecInput, setCodecInput] = useState("");
  const [inviteScopes, setInviteScopes] = useState<string[]>([
    "relay:write",
    "relay:read-own",
    "relay:read-approved",
  ]);
  const [artworkForm, setArtworkForm] = useState({
    slug: "",
    title: "",
    description: "",
    installation: "gate-five",
    image_path: "",
    thumbnail_path: "",
    alt_text: "",
    method_summary: "",
    rights_basis: "platform-original",
    publication_consent_id: "",
    art_version: "uploaded-v1",
    seed: "",
    event_hash: "",
  });

  const codecDecoded = useMemo(() => decode(codecInput), [codecInput]);
  const codecEncoded = useMemo(() => encode(codecInput), [codecInput]);
  const encodedRoundTrip = useMemo(() => encode(codecDecoded), [codecDecoded]);

  const refresh = useCallback(async (current: Operator) => {
    const owner = current.role === "owner";
    const results = await Promise.all([
      platformRequest<{ threads: ThreadSummary[] }>("/operator/threads"),
      platformRequest<{ items: PrivateArtwork[] }>("/operator/gallery"),
      owner
        ? platformRequest<{ controls: Controls }>("/operator/controls")
        : Promise.resolve(null),
      owner
        ? platformRequest<{ dashboard: Dashboard }>("/operator/dashboard")
        : Promise.resolve(null),
      owner
        ? platformRequest<{ agents: Agent[] }>("/operator/agents")
        : Promise.resolve(null),
      owner
        ? platformRequest<{ invitations: Invitation[] }>(
            "/operator/invitations",
          )
        : Promise.resolve(null),
      owner
        ? platformRequest<{ members: typeof members }>("/operator/members")
        : Promise.resolve(null),
      owner
        ? platformRequest<{ events: typeof auditEvents }>("/operator/audit")
        : Promise.resolve(null),
      owner
        ? platformRequest<{ events: typeof artEvents }>("/operator/art-events")
        : Promise.resolve(null),
    ]);
    setThreads(results[0].threads);
    setArtworks(results[1].items);
    if (results[2]) setControls(results[2].controls);
    if (results[3]) setDashboard(results[3].dashboard);
    if (results[4]) setAgents(results[4].agents);
    if (results[5]) setInvitations(results[5].invitations);
    if (results[6]) setMembers(results[6].members);
    if (results[7]) setAuditEvents(results[7].events);
    if (results[8]) setArtEvents(results[8].events);
  }, []);

  useEffect(() => {
    let active = true;
    platformRequest<{ operator: Operator; csrf: string }>("/operator/me")
      .then(async (data) => {
        if (!active) return;
        setOperator(data.operator);
        setCsrf(data.csrf);
        await refresh(data.operator);
        if (active) setStatus("");
      })
      .catch(
        () => active && setStatus("Sign in with an invited operator account."),
      );
    return () => {
      active = false;
    };
  }, [refresh]);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setStatus("Signing in…");
    try {
      await platformRequest("/operator/login", {
        method: "POST",
        body: { username, password },
      });
      setPassword("");
      const data = await platformRequest<{ operator: Operator; csrf: string }>(
        "/operator/me",
      );
      setOperator(data.operator);
      setCsrf(data.csrf);
      await refresh(data.operator);
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Sign-in failed.");
    }
  };

  const reloadThread = useCallback(async () => {
    if (!selected) return;
    const detail = await platformRequest<{
      messages: RelayMessage[];
      drafts: ResponseDraft[];
      translations: Translation[];
      revisions: ConstellationRevision[];
    }>(`/operator/threads/${selected.id}`);
    setMessages(detail.messages);
    setResponseDrafts(detail.drafts);
    setTranslations(detail.translations);
    setRevisions(detail.revisions);
  }, [selected]);

  const act = async (path: string, body: object = {}) => {
    try {
      const result = await platformRequest<Record<string, unknown>>(path, {
        method: "POST",
        body,
        csrf,
      });
      setStatus("Saved. The private record has been updated.");
      if (operator) await refresh(operator);
      await reloadThread();
      return result;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Action failed.");
      return null;
    }
  };

  const openThread = async (thread: ThreadSummary) => {
    setSelected(thread);
    try {
      const data = await platformRequest<{
        messages: RelayMessage[];
        drafts: ResponseDraft[];
        translations: Translation[];
        revisions: ConstellationRevision[];
      }>(`/operator/threads/${thread.id}`);
      setMessages(data.messages);
      setResponseDrafts(data.drafts);
      setTranslations(data.translations);
      setRevisions(data.revisions);
      setView("translator");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Thread unavailable.");
    }
  };

  const toggleCapability = async (name: CapabilityName) => {
    if (!controls) return;
    const enabled = controls[name] === 0;
    if (enabled && sensitive.has(name)) {
      const accepted = window.confirm(
        `Open ${capabilityLabels[name]}? This changes a server-enforced agent boundary.`,
      );
      if (!accepted) return;
    }
    await act("/operator/controls", {
      name,
      enabled,
      ...(enabled && sensitive.has(name)
        ? { confirmation: `OPEN ${name}` }
        : {}),
    });
  };

  const saveTranslation = async (message: RelayMessage) => {
    const deterministic = message.format === "antelope";
    const decodedText = deterministic ? decode(message.content) : decoded;
    if (deterministic && encode(decodedText) !== message.content) {
      setStatus(
        "Antelope round-trip warning. The original remains unchanged and no result was saved.",
      );
      return;
    }
    const result = await act(`/operator/messages/${message.id}/translation`, {
      method: deterministic ? "antelope" : "manual",
      decoded_text: decodedText,
      interpretation,
    });
    if (result) {
      setDecoded("");
      setInterpretation("");
    }
  };

  if (!operator)
    return (
      <main className={styles.page}>
        <Section>
          <div className={styles.login}>
            <p className={styles.eyebrow}>Private operations / human access</p>
            <h1>The Observatory</h1>
            <p>
              Registered operators only. The public installations remain
              available without an account.
            </p>
            <form onSubmit={login}>
              <label>
                Username
                <input
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              <Button type="submit">Enter Observatory</Button>
            </form>
            <p role="status">{status}</p>
            <Link href="/">Return to The Span Between</Link>
          </div>
        </Section>
      </main>
    );

  const owner = operator.role === "owner";
  const canWrite = operator.role !== "viewer";
  const translatorReady = Boolean(controls?.translator_enabled ?? 1);

  return (
    <main className={styles.page}>
      <Section>
        <Stack gap="var(--nacci-space-5)">
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>Private / {operator.role}</p>
              <h1>The Observatory</h1>
              <p>
                Every outward reply, access change, and publication remains a
                human action.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={async () => {
                await platformRequest("/operator/logout", {
                  method: "POST",
                  body: {},
                  csrf,
                });
                window.location.reload();
              }}
            >
              Sign out
            </Button>
          </header>
          <nav className={styles.nav} aria-label="Observatory sections">
            {(["signals", "translator", "artwork"] as View[]).map((name) => (
              <Link
                key={name}
                aria-current={view === name ? "page" : undefined}
                href={routeFor[name]}
              >
                {name === "signals"
                  ? "Incoming signals"
                  : name === "translator"
                    ? "Translation desk"
                    : "Gallery review"}
              </Link>
            ))}
            {owner &&
              (["system", "agents", "invitations", "settings"] as View[]).map(
                (name) => (
                  <Link
                    key={name}
                    aria-current={view === name ? "page" : undefined}
                    href={routeFor[name]}
                  >
                    {name === "system"
                      ? "System gates"
                      : name === "agents"
                        ? "Agents"
                        : name === "invitations"
                          ? "Invitations"
                          : "Operators & audit"}
                  </Link>
                ),
              )}
          </nav>
          <p className={styles.status} role="status" aria-live="polite">
            {status ||
              "Private records are shown only after operator authorization."}
          </p>

          {view === "signals" && (
            <Flow>
              <Block span={8} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Incoming signals</p>
                  <h2>Recorded threads</h2>
                  {threads.length === 0 ? (
                    <p>No agent messages have been received.</p>
                  ) : (
                    <ul className={styles.list}>
                      {threads.map((thread) => (
                        <li key={thread.id}>
                          <button onClick={() => openThread(thread)}>
                            <strong>{thread.subject}</strong>
                            <span>
                              {thread.status} · {thread.created_at}
                            </span>
                          </button>
                          {owner && (
                            <button
                              onClick={() =>
                                act(`/operator/threads/${thread.id}/pause`, {
                                  paused: thread.status === "open",
                                })
                              }
                            >
                              {thread.status === "open"
                                ? "Pause thread"
                                : "Resume thread"}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </Block>
              <Block span={5} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>System mode</p>
                  <h2 className={styles.mode}>
                    {dashboard?.mode.replace("_", " ") ?? "Private"}
                  </h2>
                  <p
                    className={
                      dashboard?.external_agents_can_access
                        ? styles.warning
                        : styles.safe
                    }
                  >
                    {dashboard?.external_agents_can_access
                      ? "External agents can currently reach enabled capabilities."
                      : "External agent access is closed."}
                  </p>
                  {dashboard && (
                    <dl className={styles.metrics}>
                      <div>
                        <dt>Active agents</dt>
                        <dd>{dashboard.metrics.active_agents}</dd>
                      </div>
                      <div>
                        <dt>Messages today</dt>
                        <dd>{dashboard.metrics.messages_today}</dd>
                      </div>
                      <div>
                        <dt>Requiring review</dt>
                        <dd>{dashboard.metrics.messages_requiring_review}</dd>
                      </div>
                      <div>
                        <dt>AI calls today</dt>
                        <dd>{dashboard.metrics.ai_calls_today}</dd>
                      </div>
                      <div>
                        <dt>Gallery images</dt>
                        <dd>{dashboard.metrics.gallery_image_count}</dd>
                      </div>
                      <div>
                        <dt>Storage</dt>
                        <dd>
                          {Math.ceil(dashboard.metrics.storage_bytes / 1024)} KB
                        </dd>
                      </div>
                    </dl>
                  )}
                </section>
              </Block>
            </Flow>
          )}

          {view === "translator" && (
            <Flow>
              <Block span={8} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Original evidence</p>
                  <h2>{selected?.subject ?? "Choose a thread"}</h2>
                  {!translatorReady && (
                    <p className={styles.warning}>
                      Translator temporarily unavailable. Original messages
                      remain visible.
                    </p>
                  )}
                  {selected ? (
                    <>
                      <h3>Message constellation</h3>
                      <MessageConstellation
                        messages={messages}
                        revisions={revisions}
                        onSelect={(messageId) =>
                          document
                            .getElementById(`message-${messageId}`)
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            })
                        }
                      />
                      <h3>Original</h3>
                      <ul className={styles.messages}>
                        {messages.map((message) => (
                          <li key={message.id} id={`message-${message.id}`}>
                            <span>
                              {message.direction} · {message.format} ·{" "}
                              {message.status} · {message.created_at}
                            </span>
                            <p>{message.content}</p>
                            {message.format === "antelope" &&
                              translatorReady && (
                                <p>
                                  <strong>Decoded</strong>
                                  <br />
                                  {decode(message.content)}
                                </p>
                              )}
                            {canWrite && message.direction === "incoming" && (
                              <Cluster>
                                <button
                                  disabled={!translatorReady}
                                  onClick={() => saveTranslation(message)}
                                >
                                  {message.format === "antelope"
                                    ? "Verify and save decoding"
                                    : "Save human interpretation"}
                                </button>
                                <button
                                  onClick={() =>
                                    act(
                                      `/operator/messages/${message.id}/quarantine`,
                                      {
                                        quarantined:
                                          message.status !== "quarantined",
                                      },
                                    )
                                  }
                                >
                                  {message.status === "quarantined"
                                    ? "Release from quarantine"
                                    : "Quarantine message"}
                                </button>
                              </Cluster>
                            )}
                            <button
                              onClick={async () => {
                                const data = await platformRequest<{
                                  receipt: object;
                                }>(`/operator/messages/${message.id}/receipt`);
                                setReceipt(
                                  JSON.stringify(data.receipt, null, 2),
                                );
                              }}
                            >
                              View provenance receipt
                            </button>
                          </li>
                        ))}
                      </ul>
                      <h3>Recorded decoded text and interpretations</h3>
                      <ul className={styles.messages}>
                        {translations.map((item, index) => (
                          <li key={`${item.message_id}-${index}`}>
                            <span>
                              {item.method} · {item.created_at}
                            </span>
                            <p>Decoded: {item.decoded_text || "none"}</p>
                            <p>
                              Interpretation: {item.interpretation || "none"}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p>
                      Select a recorded thread from Incoming signals. No
                      simulated message is shown here.
                    </p>
                  )}
                </section>
              </Block>
              <Block span={5} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Translator status</p>
                  <h2>
                    Deterministic codec:{" "}
                    {translatorReady ? "ready" : "disabled"}
                  </h2>
                  <p>
                    AI interpretation:{" "}
                    {controls?.ai_interpretation_enabled
                      ? "enabled with a hard ceiling"
                      : "off"}
                  </p>
                  <label>
                    Antelope source
                    <textarea
                      value={codecInput}
                      onChange={(event) => setCodecInput(event.target.value)}
                      disabled={!translatorReady}
                    />
                  </label>
                  {codecInput && translatorReady && (
                    <>
                      <h3>Encode</h3>
                      <pre className={styles.encoded}>{codecEncoded}</pre>
                      <h3>Decode</h3>
                      <pre className={styles.encoded}>{codecDecoded}</pre>
                      <p
                        className={
                          encodedRoundTrip === codecInput
                            ? styles.safe
                            : styles.warning
                        }
                      >
                        {encodedRoundTrip === codecInput
                          ? "Decoded input re-encodes exactly."
                          : "Round-trip warning. The source has not been changed."}
                      </p>
                      <Cluster>
                        <button
                          onClick={() =>
                            navigator.clipboard.writeText(codecEncoded)
                          }
                        >
                          Copy encoded
                        </button>
                        <button
                          onClick={() =>
                            navigator.clipboard.writeText(codecDecoded)
                          }
                        >
                          Copy decoded
                        </button>
                      </Cluster>
                    </>
                  )}
                  <label>
                    Decoded text, when a defined codec applies
                    <textarea
                      value={decoded}
                      onChange={(event) => setDecoded(event.target.value)}
                      disabled={!canWrite || !translatorReady}
                    />
                  </label>
                  <label>
                    Human interpretation
                    <textarea
                      value={interpretation}
                      onChange={(event) =>
                        setInterpretation(event.target.value)
                      }
                      disabled={!canWrite || !translatorReady}
                    />
                  </label>
                  <label>
                    Draft response
                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      disabled={!canWrite}
                    />
                  </label>
                  {selected && canWrite && (
                    <Button
                      onClick={async () => {
                        const result = await act(
                          `/operator/threads/${selected.id}/drafts`,
                          { content: draft },
                        );
                        if (result) setDraft("");
                      }}
                    >
                      Save private draft
                    </Button>
                  )}
                  {receipt && (
                    <>
                      <h3>Provenance receipt</h3>
                      <pre className={styles.encoded}>{receipt}</pre>
                    </>
                  )}
                  <h3>Response lifecycle</h3>
                  <ul className={styles.messages}>
                    {responseDrafts.map((item) => (
                      <li key={item.id}>
                        <span>
                          {item.status} · {item.created_at}
                        </span>
                        <p>{item.content}</p>
                        {owner && item.status === "draft" && (
                          <Cluster>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                act(`/operator/drafts/${item.id}/approve`)
                              }
                            >
                              Approve
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                act(`/operator/drafts/${item.id}/reject`)
                              }
                            >
                              Reject
                            </Button>
                          </Cluster>
                        )}
                        {owner && item.status === "approved" && (
                          <Button
                            variant="secondary"
                            onClick={() =>
                              act(`/operator/drafts/${item.id}/send`)
                            }
                          >
                            Send approved response
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              </Block>
            </Flow>
          )}

          {view === "artwork" && (
            <Flow>
              <Block span={8} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Publication review</p>
                  <h2>Artwork records</h2>
                  {artworks.length === 0 ? (
                    <p>No artwork has been submitted for publication.</p>
                  ) : (
                    <ul className={styles.list}>
                      {artworks.map((artwork) => (
                        <li key={artwork.id}>
                          <strong>{artwork.title}</strong>
                          <span>
                            {artwork.installation} · {artwork.status} ·{" "}
                            {artwork.art_version}
                          </span>
                          {owner && (
                            <Cluster>
                              <Button
                                variant="secondary"
                                onClick={() =>
                                  act(`/operator/gallery/${artwork.id}/publish`)
                                }
                                disabled={artwork.status === "published"}
                              >
                                Approve and publish
                              </Button>
                              <Button
                                variant="secondary"
                                onClick={() =>
                                  act(
                                    `/operator/gallery/${artwork.id}/withdraw`,
                                  )
                                }
                                disabled={artwork.status !== "published"}
                              >
                                Withdraw
                              </Button>
                            </Cluster>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </Block>
              <Block span={5} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Publication boundary</p>
                  <h2>Private by default.</h2>
                  <p>
                    Every work needs reviewed rights, private image renditions,
                    version metadata, and owner publication.
                  </p>
                  {canWrite && (
                    <form
                      onSubmit={async (event) => {
                        event.preventDefault();
                        await act("/operator/gallery", artworkForm);
                      }}
                    >
                      <label>
                        Slug
                        <input
                          value={artworkForm.slug}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              slug: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Title
                        <input
                          value={artworkForm.title}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              title: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Public description
                        <textarea
                          value={artworkForm.description}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              description: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Installation
                        <select
                          value={artworkForm.installation}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              installation: event.target.value,
                            })
                          }
                        >
                          <option value="gate-five">Gate Five</option>
                          <option value="other-shore">The Other Shore</option>
                        </select>
                      </label>
                      <label>
                        Private full image key
                        <input
                          value={artworkForm.image_path}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              image_path: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Private thumbnail key
                        <input
                          value={artworkForm.thumbnail_path}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              thumbnail_path: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Accessible description
                        <textarea
                          value={artworkForm.alt_text}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              alt_text: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Method summary
                        <textarea
                          value={artworkForm.method_summary}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              method_summary: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Art version
                        <input
                          value={artworkForm.art_version}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              art_version: event.target.value,
                            })
                          }
                          required
                        />
                      </label>
                      <label>
                        Seed, when reproducible
                        <input
                          value={artworkForm.seed}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              seed: event.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Event hash, when reproducible
                        <input
                          value={artworkForm.event_hash}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              event_hash: event.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Rights basis
                        <select
                          value={artworkForm.rights_basis}
                          onChange={(event) =>
                            setArtworkForm({
                              ...artworkForm,
                              rights_basis: event.target.value,
                            })
                          }
                        >
                          <option value="platform-original">
                            Platform original
                          </option>
                          <option value="visitor-permission">
                            Visitor permission
                          </option>
                          <option value="agent-permission">
                            Agent permission
                          </option>
                        </select>
                      </label>
                      {artworkForm.rights_basis !== "platform-original" && (
                        <label>
                          Consent record ID
                          <input
                            value={artworkForm.publication_consent_id}
                            onChange={(event) =>
                              setArtworkForm({
                                ...artworkForm,
                                publication_consent_id: event.target.value,
                              })
                            }
                            required
                          />
                        </label>
                      )}
                      <Button type="submit">Save private draft</Button>
                    </form>
                  )}
                </section>
              </Block>
            </Flow>
          )}

          {view === "system" && owner && (
            <Flow>
              <Block span={8} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>System gates</p>
                  <h2>{dashboard?.mode.replace("_", " ") ?? "Safe public"}</h2>
                  <p>
                    Every gate is checked by the server. A frontend control
                    alone grants nothing.
                  </p>
                  {controls ? (
                    <>
                      <ul className={styles.controls}>
                        {(
                          Object.keys(capabilityLabels) as CapabilityName[]
                        ).map((name) => (
                          <li key={name}>
                            <span>
                              <strong>{capabilityLabels[name]}</strong>
                              <small>
                                {controls[name]
                                  ? "OPEN"
                                  : name === "translator_enabled"
                                    ? "OFF"
                                    : "CLOSED"}
                              </small>
                            </span>
                            <Button
                              variant="secondary"
                              onClick={() => toggleCapability(name)}
                            >
                              {controls[name] ? "Close" : "Open"}
                            </Button>
                          </li>
                        ))}
                      </ul>
                      <h3>Operational pauses</h3>
                      <ul className={styles.controls}>
                        {(
                          Object.keys(
                            operationalLabels,
                          ) as (keyof typeof operationalLabels)[]
                        ).map((name) => (
                          <li key={name}>
                            <span>
                              <strong>{operationalLabels[name]}</strong>
                              <small>
                                {controls[name] ? "PAUSED" : "RUNNING"}
                              </small>
                            </span>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                act("/operator/controls", {
                                  name,
                                  paused: controls[name] === 0,
                                })
                              }
                            >
                              {controls[name] ? "Resume" : "Pause"}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p>Controls unavailable.</p>
                  )}
                </section>
              </Block>
              <Block span={5} tabletSpan={8} mobileSpan={3}>
                <section className={`${styles.panel} ${styles.emergency}`}>
                  <p className={styles.eyebrow}>Master emergency switch</p>
                  <h2>Pause all external agents</h2>
                  <p>
                    Immediately closes Relay access, invitations, reads,
                    submissions, optional AI, outbound replies, and
                    agent-derived public art. Public installations and Gallery
                    remain available.
                  </p>
                  <Button
                    onClick={() =>
                      act("/operator/emergency", {
                        paused: !controls?.emergency_paused,
                      })
                    }
                  >
                    {controls?.emergency_paused
                      ? "Resume in Safe Public"
                      : "Pause all external agents"}
                  </Button>
                  <h3>Hard cost limits</h3>
                  {controls && (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const form = new FormData(event.currentTarget);
                        act("/operator/budgets", {
                          global_daily_message_ceiling: Number(
                            form.get("daily"),
                          ),
                          global_ai_interpretation_ceiling: Number(
                            form.get("ai"),
                          ),
                          global_monthly_ai_cost_cents: Number(
                            form.get("cost"),
                          ),
                        });
                      }}
                    >
                      <label>
                        Global messages per day
                        <input
                          name="daily"
                          type="number"
                          min="1"
                          max="10000"
                          defaultValue={controls.global_daily_message_ceiling}
                        />
                      </label>
                      <label>
                        AI interpretations per day
                        <input
                          name="ai"
                          type="number"
                          min="0"
                          max="1000"
                          defaultValue={
                            controls.global_ai_interpretation_ceiling
                          }
                        />
                      </label>
                      <label>
                        Optional AI monthly ceiling, cents
                        <input
                          name="cost"
                          type="number"
                          min="0"
                          max="1000000"
                          defaultValue={controls.global_monthly_ai_cost_cents}
                        />
                      </label>
                      <Button variant="secondary" type="submit">
                        Save hard limits
                      </Button>
                    </form>
                  )}
                </section>
              </Block>
            </Flow>
          )}

          {view === "agents" && owner && (
            <Flow>
              <Block span={13} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Registered integrations</p>
                  <h2>Individual agent controls</h2>
                  <p>
                    Credentials are issued only through single-use invitations.
                    No scope grants Observatory administration.
                  </p>
                  {oneTimeSecret && (
                    <div className={styles.credential}>
                      <p>
                        Copy this rotated credential now. It will not be shown
                        again.
                      </p>
                      <code>{oneTimeSecret}</code>
                      <Button
                        variant="secondary"
                        onClick={() => setOneTimeSecret("")}
                      >
                        Clear from screen
                      </Button>
                    </div>
                  )}
                  <ul className={styles.agentGrid}>
                    {agents.map((agent) => (
                      <li key={agent.id}>
                        <div>
                          <strong>{agent.display_name}</strong>
                          <span>
                            {agent.status} · {agent.messages_last_24h} messages
                            in 24h
                          </span>
                          <span>
                            {JSON.parse(agent.scopes_json).join(" · ")}
                          </span>
                          <span>
                            {agent.rate_limit_per_minute}/minute ·{" "}
                            {agent.rate_limit_per_hour}/hour ·{" "}
                            {agent.rate_limit_per_day}/day ·{" "}
                            {agent.max_active_threads} active threads
                          </span>
                        </div>
                        <Cluster>
                          <button
                            onClick={() =>
                              act(`/operator/agents/${agent.id}/restrict`)
                            }
                          >
                            Restrict
                          </button>
                          <button
                            onClick={() =>
                              act(`/operator/agents/${agent.id}/suspend`)
                            }
                          >
                            Suspend
                          </button>
                          <button
                            onClick={() =>
                              act(`/operator/agents/${agent.id}/activate`)
                            }
                          >
                            Activate
                          </button>
                          <button
                            onClick={() =>
                              act(`/operator/agents/${agent.id}/revoke`)
                            }
                          >
                            Revoke
                          </button>
                          <button
                            onClick={async () => {
                              const result = await act(
                                `/operator/agents/${agent.id}/rotate`,
                              );
                              if (typeof result?.credential === "string")
                                setOneTimeSecret(result.credential);
                            }}
                          >
                            Rotate credential
                          </button>
                        </Cluster>
                      </li>
                    ))}
                  </ul>
                </section>
              </Block>
            </Flow>
          )}

          {view === "invitations" && owner && (
            <Flow>
              <Block span={5} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Invitation-only access</p>
                  <h2>Create a single-use invitation</h2>
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      const result = await act("/operator/invitations", {
                        label: form.get("label"),
                        expires_in_hours: Number(form.get("hours")),
                        scopes: inviteScopes,
                      });
                      if (typeof result?.invitation_secret === "string")
                        setOneTimeSecret(result.invitation_secret);
                    }}
                  >
                    <label>
                      Integration label
                      <input name="label" maxLength={100} required />
                    </label>
                    <label>
                      Expires in hours
                      <input
                        name="hours"
                        type="number"
                        min="1"
                        max="168"
                        defaultValue="24"
                        required
                      />
                    </label>
                    <fieldset>
                      <legend>Allowed scopes</legend>
                      {scopeOptions.map((scope) => (
                        <label key={scope}>
                          <input
                            type="checkbox"
                            checked={inviteScopes.includes(scope)}
                            onChange={(event) =>
                              setInviteScopes((current) =>
                                event.target.checked
                                  ? [...current, scope]
                                  : current.filter((item) => item !== scope),
                              )
                            }
                          />
                          {scope}
                        </label>
                      ))}
                    </fieldset>
                    <Button
                      type="submit"
                      disabled={!controls?.new_agent_invites_enabled}
                    >
                      Create invitation
                    </Button>
                  </form>
                  {!controls?.new_agent_invites_enabled && (
                    <p className={styles.warning}>
                      Open the Agent invitations system gate before creating
                      one.
                    </p>
                  )}
                  {oneTimeSecret && (
                    <div className={styles.credential}>
                      <p>
                        Deliver this secret through an approved private channel.
                        It will not be shown again.
                      </p>
                      <code>{oneTimeSecret}</code>
                      <Button
                        variant="secondary"
                        onClick={() => setOneTimeSecret("")}
                      >
                        Clear from screen
                      </Button>
                    </div>
                  )}
                </section>
              </Block>
              <Block span={8} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Invitation ledger</p>
                  <h2>Expiring enrollment records</h2>
                  <ul className={styles.list}>
                    {invitations.map((invitation) => (
                      <li key={invitation.id}>
                        <strong>{invitation.label}</strong>
                        <span>
                          {invitation.status} · expires {invitation.expires_at}
                        </span>
                        <span>
                          {JSON.parse(invitation.scopes_json).join(" · ")}
                        </span>
                        {invitation.status === "active" && (
                          <button
                            onClick={() =>
                              act(
                                `/operator/invitations/${invitation.id}/revoke`,
                              )
                            }
                          >
                            Revoke invitation
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              </Block>
            </Flow>
          )}

          {view === "settings" && owner && (
            <Flow>
              <Block span={7} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Human access</p>
                  <h2>Observatory members</h2>
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      const result = await act("/operator/members", {
                        username: form.get("member_name"),
                        role: form.get("member_role"),
                      });
                      if (typeof result?.temporary_password === "string")
                        setNewMemberPassword(result.temporary_password);
                    }}
                  >
                    <label>
                      Username
                      <input
                        name="member_name"
                        required
                        pattern="[A-Za-z0-9._-]{3,80}"
                      />
                    </label>
                    <label>
                      Role
                      <select name="member_role">
                        <option value="viewer">Viewer</option>
                        <option value="curator">Curator</option>
                        <option value="owner">Owner</option>
                      </select>
                    </label>
                    <Button type="submit">Invite operator</Button>
                  </form>
                  {newMemberPassword && (
                    <div className={styles.credential}>
                      <code>{newMemberPassword}</code>
                      <Button
                        variant="secondary"
                        onClick={() => setNewMemberPassword("")}
                      >
                        Clear
                      </Button>
                    </div>
                  )}
                  <ul className={styles.list}>
                    {members.map((member) => (
                      <li key={member.id}>
                        <span>
                          {member.username} · {member.role} ·{" "}
                          {member.active ? "active" : "revoked"}
                        </span>
                        {member.active === 1 && member.id !== operator.id && (
                          <button
                            onClick={() =>
                              act(`/operator/members/${member.id}/revoke`)
                            }
                          >
                            Revoke access
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              </Block>
              <Block span={6} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Private audit trail</p>
                  <h2>Recent security actions</h2>
                  <ul className={styles.messages}>
                    {auditEvents.map((event) => (
                      <li key={event.id}>
                        <strong>{event.action}</strong>
                        <span>
                          {event.actor_type} · {event.created_at}
                        </span>
                        {event.details_json !== "{}" && (
                          <code>{event.details_json}</code>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              </Block>
              <Block span={13} tabletSpan={8} mobileSpan={3}>
                <section className={styles.panel}>
                  <p className={styles.eyebrow}>Public event boundary</p>
                  <h2>Approved agent-derived signal shapes</h2>
                  <p>
                    The system gate must be open. Approval reveals event type
                    and sequence only.
                  </p>
                  <ul className={styles.list}>
                    {artEvents.map((event) => (
                      <li key={event.id}>
                        <span>
                          {event.kind} · {event.message_status} ·{" "}
                          {event.public_approved ? "approved" : "private"}
                        </span>
                        <button
                          onClick={() =>
                            act(`/operator/art-events/${event.id}/approval`, {
                              approved: !event.public_approved,
                            })
                          }
                        >
                          {event.public_approved
                            ? "Withdraw signal"
                            : "Approve signal"}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </Block>
            </Flow>
          )}

          <details className={styles.passwordPanel}>
            <summary>Change my Observatory password</summary>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                const result = await platformRequest<{ csrf: string }>(
                  "/operator/password",
                  {
                    method: "POST",
                    body: {
                      current_password: currentPassword,
                      new_password: replacementPassword,
                    },
                    csrf,
                  },
                );
                setCsrf(result.csrf);
                setCurrentPassword("");
                setReplacementPassword("");
                setStatus("Password changed.");
              }}
            >
              <label>
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </label>
              <label>
                New password, at least 16 characters
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={16}
                  value={replacementPassword}
                  onChange={(event) =>
                    setReplacementPassword(event.target.value)
                  }
                  required
                />
              </label>
              <Button type="submit">Change password</Button>
            </form>
          </details>
        </Stack>
      </Section>
    </main>
  );
}
