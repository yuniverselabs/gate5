"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Block, Button, Cluster, Flow, Section, Stack } from "@/ui";
import { platformRequest, type Controls, type Operator, type PrivateArtwork, type RelayMessage, type ResponseDraft, type ThreadSummary, type Translation } from "@/lib/platformApi";
import { decode, encode } from "@/lib/antelope";
import { MessageConstellation } from "@/components/MessageConstellation/MessageConstellation";
import type { ConstellationRevision } from "@/lib/messageConstellation";
import styles from "./ObservatoryPlatform.module.scss";

type View = "signals" | "translator" | "artwork" | "settings";
const controlLabels: Record<keyof Omit<Controls, "updated_at">, string> = {
  relay_paused: "Agent submissions", outbound_paused: "Outbound replies", models_paused: "Optional model processing",
  publication_paused: "Gallery publication", maintenance_mode: "Relay maintenance mode",
};

export function ObservatoryPlatform({ initialView = "signals" }: { initialView?: View }) {
  const [operator, setOperator] = useState<Operator | null>(null);
  const [csrf, setCsrf] = useState("");
  const [status, setStatus] = useState("Checking private access…");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [view, setView] = useState<View>(initialView);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [selected, setSelected] = useState<ThreadSummary | null>(null);
  const [messages, setMessages] = useState<RelayMessage[]>([]);
  const [responseDrafts, setResponseDrafts] = useState<ResponseDraft[]>([]);
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [revisions, setRevisions] = useState<ConstellationRevision[]>([]);
  const [controls, setControls] = useState<Controls | null>(null);
  const [agents, setAgents] = useState<{ id: string; display_name: string; status: string }[]>([]);
  const [newCredential, setNewCredential] = useState("");
  const [members, setMembers] = useState<{ id: string; username: string; role: string; active: number }[]>([]);
  const [newMemberPassword, setNewMemberPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [replacementPassword, setReplacementPassword] = useState("");
  const [audit, setAudit] = useState<{ id: string; action: string; actor_type: string; created_at: string }[]>([]);
  const [artEvents, setArtEvents] = useState<{ id: string; kind: string; message_id: string; message_status: string; public_approved: number; created_at: string }[]>([]);
  const [receipt, setReceipt] = useState("");
  const [artworks, setArtworks] = useState<PrivateArtwork[]>([]);
  const [draft, setDraft] = useState("");
  const [decoded, setDecoded] = useState("");
  const [interpretation, setInterpretation] = useState("");
  const [artworkForm, setArtworkForm] = useState({ slug: "", title: "", description: "", installation: "gate-five", image_path: "", thumbnail_path: "", alt_text: "", method_summary: "", rights_basis: "platform-original", publication_consent_id: "" });

  const refresh = useCallback(async (current: Operator) => {
    const results = await Promise.all([
      platformRequest<{ threads: ThreadSummary[] }>("/operator/threads"),
      platformRequest<{ items: PrivateArtwork[] }>("/operator/gallery"),
      current.role === "owner" ? platformRequest<{ controls: Controls }>("/operator/controls") : Promise.resolve(null),
      current.role === "owner" ? platformRequest<{ agents: typeof agents }>("/operator/agents") : Promise.resolve(null),
      current.role === "owner" ? platformRequest<{ members: typeof members }>("/operator/members") : Promise.resolve(null),
      current.role === "owner" ? platformRequest<{ events: typeof audit }>("/operator/audit") : Promise.resolve(null),
      current.role === "owner" ? platformRequest<{ events: typeof artEvents }>("/operator/art-events") : Promise.resolve(null),
    ]);
    setThreads(results[0].threads);
    setArtworks(results[1].items);
    if (results[2]) setControls(results[2].controls);
    if (results[3]) setAgents(results[3].agents);
    if (results[4]) setMembers(results[4].members);
    if (results[5]) setAudit(results[5].events);
    if (results[6]) setArtEvents(results[6].events);
  }, []);

  useEffect(() => {
    let active = true;
    platformRequest<{ operator: Operator; csrf: string }>("/operator/me")
      .then(async (data) => { if (!active) return; setOperator(data.operator); setCsrf(data.csrf); await refresh(data.operator); if (active) setStatus(""); })
      .catch(() => { if (active) setStatus("Sign in with an invited operator account."); });
    return () => { active = false; };
  }, [refresh]);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setStatus("Signing in…");
    try {
      await platformRequest("/operator/login", { method: "POST", body: { username, password } });
      setPassword("");
      const data = await platformRequest<{ operator: Operator; csrf: string }>("/operator/me");
      setOperator(data.operator); setCsrf(data.csrf); await refresh(data.operator); setStatus("");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Sign-in failed."); }
  };
  const act = async (path: string, body: object = {}) => {
    try { const result = await platformRequest<Record<string, unknown>>(path, { method: "POST", body, csrf }); setStatus("Saved. The private record has been updated."); if (operator) await refresh(operator); if (selected) { const detail = await platformRequest<{ messages: RelayMessage[]; drafts: ResponseDraft[]; translations: Translation[]; revisions: ConstellationRevision[] }>(`/operator/threads/${selected.id}`); setMessages(detail.messages); setResponseDrafts(detail.drafts); setTranslations(detail.translations); setRevisions(detail.revisions); } return result; }
    catch (error) { setStatus(error instanceof Error ? error.message : "Action failed."); return null; }
  };
  const openThread = async (thread: ThreadSummary) => {
    setSelected(thread);
    try { const data = await platformRequest<{ messages: RelayMessage[]; drafts: ResponseDraft[]; translations: Translation[]; revisions: ConstellationRevision[] }>(`/operator/threads/${thread.id}`); setMessages(data.messages); setResponseDrafts(data.drafts); setTranslations(data.translations); setRevisions(data.revisions); setView("translator"); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Thread unavailable."); }
  };
  const saveTranslation = async (message: RelayMessage) => {
    const deterministic = message.format === "antelope";
    const result = await act(`/operator/messages/${message.id}/translation`, {
      method: deterministic ? "antelope" : "manual",
      decoded_text: deterministic ? decode(message.content) : decoded,
      interpretation,
    });
    if (result) { setDecoded(""); setInterpretation(""); }
  };
  const showReceipt = async (message: RelayMessage) => {
    try {
      const data = await platformRequest<{ receipt: object }>(`/operator/messages/${message.id}/receipt`);
      setReceipt(JSON.stringify(data.receipt, null, 2));
    } catch (error) { setStatus(error instanceof Error ? error.message : "Receipt unavailable."); }
  };

  if (!operator) return <main className={styles.page}><Section><div className={styles.login}><p className={styles.eyebrow}>Private operations / human access</p><h1>The Observatory</h1><p>Registered operators only. The public installations remain available without an account.</p><form onSubmit={login}><label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><Button type="submit">Enter Observatory</Button></form><p role="status">{status}</p><Link href="/">Return to The Span Between</Link></div></Section></main>;

  const canWrite = operator.role !== "viewer";
  return <main className={styles.page}><Section><Stack gap="var(--nacci-space-5)">
    <header className={styles.header}><div><p className={styles.eyebrow}>Private / {operator.role}</p><h1>The Observatory</h1><p>Evidence before certainty. Every outward reply and publication requires a human action.</p></div><Button variant="secondary" onClick={async () => { try { await platformRequest("/operator/logout", { method: "POST", body: {}, csrf }); window.location.reload(); } catch (error) { setStatus(error instanceof Error ? error.message : "Sign-out failed."); } }}>Sign out</Button></header>
    <nav className={styles.nav} aria-label="Observatory sections"><button aria-current={view === "signals" ? "page" : undefined} onClick={() => setView("signals")}>Incoming signals</button><button aria-current={view === "translator" ? "page" : undefined} onClick={() => setView("translator")}>Translation desk</button><button aria-current={view === "artwork" ? "page" : undefined} onClick={() => setView("artwork")}>Gallery review</button>{operator.role === "owner" && <button aria-current={view === "settings" ? "page" : undefined} onClick={() => setView("settings")}>System controls</button>}</nav>
    <p className={styles.status} role="status" aria-live="polite">{status || "Private records are shown only after operator authorization."}</p>
    {view === "signals" && <Flow><Block span={8} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Incoming signals</p><h2>Recorded threads</h2>{threads.length === 0 ? <p>No agent messages have been received.</p> : <ul className={styles.list}>{threads.map((thread) => <li key={thread.id}><button onClick={() => openThread(thread)}><strong>{thread.subject}</strong><span>{thread.status} · {thread.created_at}</span></button>{operator.role === "owner" && <button onClick={() => act(`/operator/threads/${thread.id}/pause`, { paused: thread.status === "open" })}>{thread.status === "open" ? "Pause thread" : "Resume thread"}</button>}</li>)}</ul>}</section></Block><Block span={5} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>System state</p><h2>Authority remains human.</h2><p>The Relay accepts only registered credentials while its server controls permit ingress. A missing backend leaves this room closed.</p><p>Active threads: {threads.filter((thread) => thread.status === "open").length}</p></section></Block></Flow>}
    {view === "translator" && <Flow><Block span={8} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Original evidence</p><h2>{selected?.subject ?? "Choose a thread"}</h2>{selected ? <><h3>Message constellation</h3><MessageConstellation messages={messages} revisions={revisions} onSelect={(id) => document.getElementById(`message-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })} /><h3>Original records</h3><ul className={styles.messages}>{messages.map((message) => <li key={message.id} id={`message-${message.id}`}><span>{message.direction} · {message.format} · {message.status} · {message.created_at}</span><p>{message.content}</p>{message.format === "antelope" && <p><strong>Deterministic Antelope decoding:</strong> {decode(message.content)}</p>}{canWrite && message.direction === "incoming" && <><button onClick={() => saveTranslation(message)}>{message.format === "antelope" ? "Save Antelope decoder result" : "Save manual interpretation"}</button><button onClick={() => act(`/operator/messages/${message.id}/quarantine`, { quarantined: message.status !== "quarantined" })}>{message.status === "quarantined" ? "Release from quarantine" : "Quarantine message"}</button></>}<button onClick={() => showReceipt(message)}>View provenance receipt</button></li>)}</ul><h3>Recorded translations</h3><ul className={styles.messages}>{translations.map((item, index) => <li key={`${item.message_id}-${index}`}><span>{item.method} · {item.created_at}</span><p>Decoded: {item.decoded_text || "none"}</p><p>Interpretation: {item.interpretation || "none"}</p></li>)}</ul></> : <p>Select a recorded thread from Incoming signals. No simulated message is shown here.</p>}</section></Block><Block span={5} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Translation and response</p><h2>Review before reply</h2><label>Decoded text, if a defined codec applies<textarea value={decoded} onChange={(event) => setDecoded(event.target.value)} disabled={!canWrite} /></label><label>Human interpretation<textarea value={interpretation} onChange={(event) => setInterpretation(event.target.value)} disabled={!canWrite} /></label><label>Response draft<textarea value={draft} onChange={(event) => setDraft(event.target.value)} disabled={!canWrite} /></label>{selected && canWrite && <Button onClick={async () => { const result = await act(`/operator/threads/${selected.id}/drafts`, { content: draft }); if (result) setDraft(""); }}>Save draft</Button>}<p>Antelope encoding uses the exact reversible version 1 mapping. Other text requires human interpretation.</p>{draft && <><p>Optional Antelope encoding of this draft:</p><pre className={styles.encoded}>{encode(draft)}</pre><button onClick={() => navigator.clipboard.writeText(encode(draft))}>Copy encoded draft</button></>}<p>Drafts are private. Only an owner can approve and send one.</p>{receipt && <><h3>Provenance receipt</h3><pre className={styles.encoded}>{receipt}</pre><button onClick={() => navigator.clipboard.writeText(receipt)}>Copy receipt JSON</button></>}<h3>Response drafts</h3><ul className={styles.messages}>{responseDrafts.map((item) => <li key={item.id}><span>{item.status} · {item.created_at}</span><p>{item.content}</p>{operator.role === "owner" && item.status === "draft" && <Button variant="secondary" onClick={() => act(`/operator/drafts/${item.id}/approve`)}>Approve and send</Button>}</li>)}</ul></section></Block></Flow>}
    {view === "artwork" && <Flow><Block span={8} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Publication review</p><h2>Artwork records</h2>{artworks.length === 0 ? <p>No artwork has been submitted for publication.</p> : <ul className={styles.list}>{artworks.map((artwork) => <li key={artwork.id}><strong>{artwork.title}</strong><span>{artwork.installation} · {artwork.status} · {artwork.rights_basis}</span>{operator.role === "owner" && <Cluster><Button variant="secondary" onClick={() => act(`/operator/gallery/${artwork.id}/publish`)} disabled={artwork.status === "published"}>Approve and publish</Button><Button variant="secondary" onClick={() => act(`/operator/gallery/${artwork.id}/withdraw`)} disabled={artwork.status !== "published"}>Withdraw</Button></Cluster>}</li>)}</ul>}</section></Block><Block span={5} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Publication boundary</p><h2>Private by default.</h2><p>Visitor sessions and Relay messages never enter the Gallery automatically. A reviewed artwork record, verified rights, approved image files, and owner action are required before publication.</p>{canWrite && <form onSubmit={async (event) => { event.preventDefault(); await act("/operator/gallery", artworkForm); }}><h3>Prepare private artwork record</h3><label>Slug<input value={artworkForm.slug} onChange={(event) => setArtworkForm({ ...artworkForm, slug: event.target.value })} required /></label><label>Title<input value={artworkForm.title} onChange={(event) => setArtworkForm({ ...artworkForm, title: event.target.value })} required /></label><label>Public description<textarea value={artworkForm.description} onChange={(event) => setArtworkForm({ ...artworkForm, description: event.target.value })} required /></label><label>Installation<select value={artworkForm.installation} onChange={(event) => setArtworkForm({ ...artworkForm, installation: event.target.value })}><option value="gate-five">Gate Five</option><option value="other-shore">The Other Shore</option></select></label><label>Private full image key<input value={artworkForm.image_path} onChange={(event) => setArtworkForm({ ...artworkForm, image_path: event.target.value })} placeholder="first-study" required /></label><label>Private thumbnail key<input value={artworkForm.thumbnail_path} onChange={(event) => setArtworkForm({ ...artworkForm, thumbnail_path: event.target.value })} placeholder="first-study-thumb" required /></label><label>Accessible image description<textarea value={artworkForm.alt_text} onChange={(event) => setArtworkForm({ ...artworkForm, alt_text: event.target.value })} required /></label><label>Generative method summary<textarea value={artworkForm.method_summary} onChange={(event) => setArtworkForm({ ...artworkForm, method_summary: event.target.value })} required /></label><label>Rights basis<select value={artworkForm.rights_basis} onChange={(event) => setArtworkForm({ ...artworkForm, rights_basis: event.target.value })}><option value="platform-original">Platform original only</option><option value="visitor-permission">Visitor permission recorded</option><option value="agent-permission">Agent permission recorded</option></select></label>{artworkForm.rights_basis !== "platform-original" && <label>Publication consent record ID<input value={artworkForm.publication_consent_id} onChange={(event) => setArtworkForm({ ...artworkForm, publication_consent_id: event.target.value })} required /></label>}<Button type="submit">Save private draft</Button></form>}</section></Block></Flow>}
    {view === "settings" && operator.role === "owner" && <Flow><Block span={8} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Emergency controls</p><h2>Pause and resume</h2>{controls ? <ul className={styles.controls}>{(Object.keys(controlLabels) as (keyof typeof controlLabels)[]).map((name) => <li key={name}><span>{controlLabels[name]}</span><Button variant="secondary" onClick={() => act("/operator/controls", { name, paused: controls[name] === 0 })}>{controls[name] ? "Paused — enable" : "Active — pause"}</Button></li>)}</ul> : <p>Controls unavailable.</p>}</section></Block><Block span={5} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Registered integrations</p><h2>Agent access</h2><p>{agents.length} registered credentials. A credential is shown only once when issued.</p><form onSubmit={async (event) => { event.preventDefault(); const data = await act("/operator/agents", { display_name: (event.currentTarget.elements.namedItem("agent_name") as HTMLInputElement).value }); if (data && typeof data.credential === "string") setNewCredential(data.credential); }}><label>Integration name<input name="agent_name" required maxLength={100} /></label><Button type="submit">Register agent</Button></form>{newCredential && <div className={styles.credential}><p>Copy this credential now. It will not be shown again.</p><code>{newCredential}</code><Button variant="secondary" onClick={() => setNewCredential("")}>Clear from screen</Button></div>}<ul className={styles.list}>{agents.map((agent) => <li key={agent.id}><span>{agent.display_name} · {agent.status}</span>{agent.status === "active" && <><button onClick={async () => { const result = await act(`/operator/agents/${agent.id}/rotate`); if (result && typeof result.credential === "string") setNewCredential(result.credential); }}>Rotate credential</button><button onClick={() => act(`/operator/agents/${agent.id}/revoke`)}>Revoke</button></>}</li>)}</ul></section></Block><Block span={8} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Human access</p><h2>Observatory members</h2><form onSubmit={async (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const result = await act("/operator/members", { username: form.get("member_name"), role: form.get("member_role") }); if (result && typeof result.temporary_password === "string") setNewMemberPassword(result.temporary_password); }}><label>Username<input name="member_name" required pattern="[A-Za-z0-9._-]{3,80}" /></label><label>Role<select name="member_role"><option value="viewer">Viewer</option><option value="curator">Curator</option><option value="owner">Owner</option></select></label><Button type="submit">Invite operator</Button></form>{newMemberPassword && <div className={styles.credential}><p>Copy this temporary password now. It will not be shown again.</p><code>{newMemberPassword}</code><Button variant="secondary" onClick={() => setNewMemberPassword("")}>Clear from screen</Button></div>}<ul className={styles.list}>{members.map((member) => <li key={member.id}><span>{member.username} · {member.role} · {member.active ? "active" : "revoked"}</span>{member.active === 1 && member.id !== operator.id && <button onClick={() => act(`/operator/members/${member.id}/revoke`)}>Revoke access</button>}</li>)}</ul></section></Block><Block span={5} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Private audit trail</p><h2>Recent actions</h2><ul className={styles.messages}>{audit.map((event) => <li key={event.id}><strong>{event.action}</strong><span>{event.actor_type} · {event.created_at}</span></li>)}</ul></section></Block><Block span={13} tabletSpan={8} mobileSpan={3}><section className={styles.panel}><p className={styles.eyebrow}>Public event boundary</p><h2>Approved signal shapes</h2><p>Only event type and sequence leave this private system. Approval reveals no message text, agent, thread, or timestamp. Quarantine or revision withdraws an earlier approved event automatically.</p><ul className={styles.list}>{artEvents.map((event) => <li key={event.id}><span>{event.kind} · {event.message_status} · {event.created_at} · {event.public_approved ? "public projection approved" : "private"}</span><button onClick={() => act(`/operator/art-events/${event.id}/approval`, { approved: !event.public_approved })}>{event.public_approved ? "Withdraw public signal" : "Approve event shape"}</button></li>)}</ul></section></Block></Flow>}
    <details className={styles.passwordPanel}><summary>Change my Observatory password</summary><form onSubmit={async (event) => { event.preventDefault(); try { const result = await platformRequest<{ csrf: string }>("/operator/password", { method: "POST", body: { current_password: currentPassword, new_password: replacementPassword }, csrf }); setCsrf(result.csrf); setCurrentPassword(""); setReplacementPassword(""); setStatus("Password changed."); } catch (error) { setStatus(error instanceof Error ? error.message : "Password change failed."); } }}><label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label><label>New password, at least 16 characters<input type="password" autoComplete="new-password" minLength={16} value={replacementPassword} onChange={(event) => setReplacementPassword(event.target.value)} required /></label><Button type="submit">Change password</Button></form></details>
  </Stack></Section></main>;
}
