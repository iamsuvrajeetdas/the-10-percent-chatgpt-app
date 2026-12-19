import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  ChevronRight,
  Droplets,
  Flower2,
  Gem,
  Home,
  Info,
  LockKeyhole,
  MapPin,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  FlowerState,
  PublicPersonContext,
  RelationshipDuration,
  RelationshipType,
  TrustPosition,
  WidgetPayload,
} from "../../server/src/types.js";
import { bridge, type ToolResult } from "./bridge.js";
import {
  demoContribute,
  demoGetPerson,
  demoPayload,
  demoRequestContext,
  demoSearch,
  demoWaterFlower,
} from "./demo.js";

type LocalView = WidgetPayload["view"] | "account";

const trustOptions: Array<{
  value: TrustPosition;
  title: string;
  description: string;
  tone: string;
}> = [
  {
    value: "VOUCH",
    title: "I vouch",
    description: "I have direct experience and trust this person.",
    tone: "gold",
  },
  {
    value: "WOULD_INTRODUCE",
    title: "I would introduce",
    description: "I would feel comfortable introducing him to others.",
    tone: "violet",
  },
  {
    value: "KNOW",
    title: "I know him / not sure yet",
    description: "I know him, but I am not taking a trust position.",
    tone: "blue",
  },
  {
    value: "WILL_NOT_VOUCH",
    title: "I will not vouch",
    description: "Based on my experience, I would not put my judgment behind him.",
    tone: "indigo",
  },
];

const relationshipLabels: Record<RelationshipType, string> = {
  FRIEND: "Friend",
  COLLEAGUE: "Colleague",
  WORKED_TOGETHER: "Worked together",
  DATED: "Dated",
  FORMER_PARTNER: "Former partner",
  ACQUAINTANCE: "Acquaintance",
  FAMILY_CONNECTION: "Family connection",
  SCHOOL_OR_UNIVERSITY: "School / university",
  PROFESSIONAL_NETWORK: "Professional network",
  COMMUNITY: "Community",
  OTHER: "Other",
};

const durationLabels: Record<RelationshipDuration, string> = {
  UNDER_6_MONTHS: "Under 6 months",
  "6_TO_12_MONTHS": "6–12 months",
  "1_TO_3_YEARS": "1–3 years",
  "3_TO_5_YEARS": "3–5 years",
  "5_PLUS_YEARS": "5+ years",
};

function asPayload(value: unknown): WidgetPayload | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<WidgetPayload>;
  if (!candidate.member || !candidate.metrics || !candidate.flower) return null;
  return candidate as WidgetPayload;
}

function FloralMark({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? "floral-mark floral-mark--small" : "floral-mark"} aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <span key={index} style={{ transform: `rotate(${index * 45}deg)` }} />
      ))}
      <i />
    </span>
  );
}

function CrystalFlower({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      className={compact ? "crystal-flower crystal-flower--compact" : "crystal-flower"}
      viewBox="0 0 360 330"
      role="img"
      aria-label="Liora, a purple crystal paper flower"
    >
      <defs>
        <linearGradient id="petal-violet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c7b8ff" />
          <stop offset="0.45" stopColor="#7762d7" />
          <stop offset="1" stopColor="#2b276f" />
        </linearGradient>
        <linearGradient id="petal-gold" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#6a57c9" />
          <stop offset="0.58" stopColor="#c8b9ff" />
          <stop offset="1" stopColor="#ffd277" />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset="0" stopColor="#ffd46f" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#9d7bff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#281f6c" stopOpacity="0" />
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <ellipse cx="180" cy="285" rx="150" ry="34" fill="url(#halo)" />
      <g filter="url(#glow)" stroke="#b8a8ff" strokeWidth="1.3" strokeLinejoin="round">
        <polygon points="180,274 139,176 180,198 207,154 216,266" fill="url(#petal-violet)" />
        <polygon points="179,262 83,204 145,198 128,137 184,218" fill="url(#petal-violet)" />
        <polygon points="183,259 278,201 216,198 237,137 179,218" fill="url(#petal-violet)" />
        <polygon points="180,225 148,105 181,148 210,80 213,207" fill="url(#petal-gold)" />
        <polygon points="176,227 102,111 160,153 169,73 191,203" fill="url(#petal-violet)" />
        <polygon points="186,228 263,112 207,154 194,72 174,204" fill="url(#petal-violet)" />
        <polygon points="180,199 153,54 181,105 213,42 200,186" fill="url(#petal-gold)" />
        <polygon points="180,194 181,16 203,96 226,77" fill="url(#petal-violet)" />
      </g>
      <circle cx="181" cy="201" r="11" fill="#ffd47b" filter="url(#glow)" />
      <ellipse cx="180" cy="292" rx="121" ry="19" fill="none" stroke="#ffd169" strokeWidth="4" opacity="0.9" />
      <ellipse cx="180" cy="292" rx="88" ry="11" fill="none" stroke="#7965e6" strokeWidth="3" opacity="0.8" />
      <g fill="#ffd87f">
        <circle cx="58" cy="111" r="2.2" /><circle cx="296" cy="131" r="2.2" />
        <circle cx="309" cy="223" r="1.8" /><circle cx="76" cy="238" r="1.8" />
        <circle cx="251" cy="63" r="1.6" /><circle cx="119" cy="72" r="1.6" />
      </g>
    </svg>
  );
}

function PrivacyStrip() {
  return (
    <div className="privacy-strip" aria-label="Privacy promises">
      <span><LockKeyhole size={13} /> Private by design</span>
      <span><ShieldCheck size={13} /> Verified members</span>
      <span><FloralMark small /> Women only</span>
    </div>
  );
}

function PatternNotice({ pattern }: { pattern: PublicPersonContext["patternState"] }) {
  if (pattern === "POSITIVE_PATTERN") {
    return (
      <div className="pattern-card pattern-card--positive">
        <Sparkles size={20} />
        <div><strong>Strong trust pattern</strong><p>Independent relationships show consistent positive context.</p></div>
      </div>
    );
  }
  if (pattern === "ADDITIONAL_CONTEXT_RECOMMENDED") {
    return (
      <div className="pattern-card pattern-card--caution">
        <Gem size={20} />
        <div><strong>Additional context may be useful</strong><p>Every connection sees the world differently. Learn more before you decide.</p></div>
      </div>
    );
  }
  return (
    <div className="pattern-card">
      <Info size={20} />
      <div><strong>Limited network context</strong><p>There is not enough independent information for a meaningful pattern yet.</p></div>
    </div>
  );
}

export function App() {
  const initial = asPayload(bridge.initialToolOutput) ?? demoPayload;
  const [payload, setPayload] = useState<WidgetPayload>(initial);
  const [view, setView] = useState<LocalView>(initial.view);
  const [person, setPerson] = useState<PublicPersonContext | null>(initial.person);
  const [results, setResults] = useState<PublicPersonContext[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void bridge.initialize();
    return bridge.subscribe((result) => {
      const content = result.structuredContent;
      if (!content) return;
      const nextPayload = asPayload(content);
      if (nextPayload) {
        setPayload(nextPayload);
        setPerson(nextPayload.person);
        setView(nextPayload.view);
      }
      if (Array.isArray(content.results)) {
        setResults(content.results as PublicPersonContext[]);
      }
      if (content.person && typeof content.person === "object") {
        setPerson(content.person as PublicPersonContext);
      }
      if (content.flower && typeof content.flower === "object") {
        setPayload((current) => ({
          ...current,
          flower: content.flower as FlowerState,
        }));
      }
    });
  }, []);

  useEffect(() => {
    bridge.persistWidgetState({ view, selectedPersonId: person?.id ?? null });
  }, [person?.id, view]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3_200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showResultError = (result: ToolResult, fallback: string) => {
    if (!result.isError) return false;
    setToast(result.content?.[0]?.text ?? fallback);
    return true;
  };

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2) {
      setToast("Enter at least two characters for an intentional search.");
      return;
    }
    setBusy("search");
    const result = await bridge.callTool(
      "search_private_network",
      { query: query.trim() },
      () => demoSearch(query),
    );
    if (!showResultError(result, "Search could not be completed.")) {
      const next = (result.structuredContent?.results ?? []) as PublicPersonContext[];
      setResults(next);
      if (next.length === 0) setToast("No close match. Broad browsing stays disabled.");
    }
    setBusy(null);
  };

  const openPerson = async (selected: PublicPersonContext) => {
    setBusy(selected.id);
    const result = await bridge.callTool(
      "get_person_context",
      { personId: selected.id },
      () => demoGetPerson(selected.id),
    );
    if (!showResultError(result, "Private context could not be loaded.")) {
      const next = result.structuredContent?.person as PublicPersonContext;
      setPerson(next ?? selected);
      setView("person");
    }
    setBusy(null);
  };

  const requestMoreContext = async () => {
    if (!person) return;
    setBusy("request");
    const result = await bridge.callTool(
      "request_private_context",
      { personId: person.id, mutationId: crypto.randomUUID() },
      () => demoRequestContext(person.id),
    );
    if (!showResultError(result, "The request could not be queued.")) {
      setToast("Private request queued. Contributor identities remain hidden.");
    }
    setBusy(null);
  };

  const water = async () => {
    setBusy("water");
    const result = await bridge.callTool(
      "water_flower",
      { mutationId: crypto.randomUUID() },
      demoWaterFlower,
    );
    if (!showResultError(result, "Liora could not be watered.")) {
      const next = result.structuredContent?.flower as FlowerState;
      if (next) setPayload((current) => ({ ...current, flower: next }));
      setToast("Liora is glowing a little brighter.");
    }
    setBusy(null);
  };

  const goHome = () => {
    setView("home");
    window.setTimeout(() => searchInput.current?.focus(), 50);
  };

  const screen = useMemo(() => {
    if (view === "person" && person) {
      return (
        <PersonScreen
          person={person}
          onContribute={() => setView("contribute")}
          onRequest={requestMoreContext}
          busy={busy === "request"}
        />
      );
    }
    if (view === "contribute" && person) {
      return (
        <ContributionScreen
          person={person}
          onSaved={(next) => {
            setPerson(next);
            setView("person");
            setToast("Your response is private and shown to others only in aggregate.");
          }}
          onCancel={() => setView("person")}
          setBusy={setBusy}
        />
      );
    }
    if (view === "flower") {
      return <FlowerScreen flower={payload.flower} onWater={water} busy={busy === "water"} />;
    }
    if (view === "account") {
      return <AccountScreen chosenName={payload.member.chosenName} />;
    }
    return (
      <HomeScreen
        payload={payload}
        query={query}
        setQuery={setQuery}
        onSearch={search}
        results={results}
        onOpenPerson={openPerson}
        busy={busy}
        searchInput={searchInput}
        onFlower={() => setView("flower")}
      />
    );
  }, [busy, payload, person, query, results, view]);

  const canGoBack = view === "person" || view === "contribute" || view === "account";

  return (
    <main className="app-frame">
      <div className="ambient ambient--one" />
      <div className="ambient ambient--two" />
      <section className="app-shell">
        <header className="topbar">
          {canGoBack ? (
            <button className="icon-button" onClick={() => setView(view === "contribute" ? "person" : "home")} aria-label="Go back">
              <ArrowLeft size={20} />
            </button>
          ) : (
            <button className="brand-button" onClick={goHome} aria-label="The 10% home">
              <FloralMark />
            </button>
          )}
          <div className="wordmark"><span>The</span> 10%</div>
          <div className="topbar-actions">
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
            <button className="icon-button" onClick={() => bridge.requestFullscreen()} aria-label="View fullscreen"><Settings2 size={18} /></button>
          </div>
        </header>

        <div className="screen" key={view}>{screen}</div>

        <nav className="bottom-nav" aria-label="Primary navigation">
          <button className={view === "home" ? "active" : ""} onClick={goHome}><Home size={19} /><span>Home</span></button>
          <button onClick={goHome}><UsersRound size={19} /><span>Network</span></button>
          <button className={view === "flower" ? "active" : ""} onClick={() => setView("flower")}><Flower2 size={19} /><span>Flower</span></button>
          <button className={view === "account" ? "active" : ""} onClick={() => setView("account")}><UserRound size={19} /><span>Profile</span></button>
        </nav>
      </section>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

function HomeScreen({
  payload,
  query,
  setQuery,
  onSearch,
  results,
  onOpenPerson,
  busy,
  searchInput,
  onFlower,
}: {
  payload: WidgetPayload;
  query: string;
  setQuery: (value: string) => void;
  onSearch: (event: React.FormEvent) => void;
  results: PublicPersonContext[];
  onOpenPerson: (person: PublicPersonContext) => void;
  busy: string | null;
  searchInput: React.RefObject<HTMLInputElement | null>;
  onFlower: () => void;
}) {
  return (
    <div className="home-screen">
      <div className="eyebrow">Private network · Authorized member</div>
      <h1>Who are you<br /><em>looking for?</em></h1>
      <p className="intro">Find people through trusted connections within The 10% network.</p>

      <form className="search-form" onSubmit={onSearch}>
        <label>
          <Search size={18} />
          <input
            ref={searchInput}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or exact handle"
            autoComplete="off"
            aria-label="Search by name or social handle"
          />
          <Sparkles className="search-spark" size={17} />
        </label>
        <button className="gold-button" type="submit" disabled={busy === "search"}>
          <LockKeyhole size={16} /> {busy === "search" ? "Searching privately…" : "Search privately"}
        </button>
      </form>
      <PrivacyStrip />

      {results.length > 0 && (
        <div className="result-list" aria-live="polite">
          <div className="section-label">Close matches</div>
          {results.map((person) => (
            <button className="result-row" key={person.id} onClick={() => onOpenPerson(person)} disabled={busy === person.id}>
              <span className="avatar avatar--small">{person.initials}</span>
              <span><strong>{person.fullName}</strong><small>{person.handle} · {person.city}</small></span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}

      <button className="flower-preview" onClick={onFlower}>
        <div>
          <span className="section-label">Your paper flower</span>
          <h2>{payload.flower.name}</h2>
          <p>A rare bloom that reflects your growth and care.</p>
          <div className="water-inline"><span>{payload.flower.waterLevel}%</span><i><b style={{ width: `${payload.flower.waterLevel}%` }} /></i></div>
        </div>
        <CrystalFlower compact />
      </button>

      <div className="knowledge-card">
        <div><span>{payload.metrics.peopleEstablished}</span><small>people established</small></div>
        <div><span>{payload.metrics.vouchCount}</span><small>you vouch for</small></div>
        <div><span>{payload.metrics.introduceCount}</span><small>you would introduce</small></div>
      </div>
    </div>
  );
}

function PersonScreen({
  person,
  onContribute,
  onRequest,
  busy,
}: {
  person: PublicPersonContext;
  onContribute: () => void;
  onRequest: () => void;
  busy: boolean;
}) {
  return (
    <div className="person-screen">
      <div className="person-heading">
        <span className="avatar">{person.initials}</span>
        <div>
          <h1>{person.fullName} <BadgeCheck className="verified" size={19} /></h1>
          <p>{person.handle}</p>
          <small><MapPin size={13} /> {person.city}</small>
        </div>
      </div>

      <section className="trust-summary">
        <div className="summary-title"><strong>Trust summary</strong><Info size={16} /></div>
        <div className="summary-grid">
          <div><small>Known by</small><span>{person.knownCount}</span><em>members</em></div>
          <div><small>I vouch</small><span>{person.vouchCount}</span><em>members</em></div>
          <div><small>Would introduce</small><span>{person.introduceCount}</span><em>members</em></div>
        </div>
      </section>

      <PatternNotice pattern={person.patternState} />

      {person.patternState === "ADDITIONAL_CONTEXT_RECOMMENDED" && (
        <button className="gold-button" onClick={onRequest} disabled={busy}>
          <LockKeyhole size={16} /> {busy ? "Requesting privately…" : "Request context"}
        </button>
      )}
      <button className="secondary-button" onClick={onContribute}>
        <ShieldCheck size={18} /> {person.currentMemberPosition ? "Update my private position" : "Yes, I know him"}
      </button>
      <p className="private-note"><LockKeyhole size={14} /> Your response is private. It will never be shared with him.</p>
    </div>
  );
}

function ContributionScreen({
  person,
  onSaved,
  onCancel,
  setBusy,
}: {
  person: PublicPersonContext;
  onSaved: (person: PublicPersonContext) => void;
  onCancel: () => void;
  setBusy: (value: string | null) => void;
}) {
  const [position, setPosition] = useState<TrustPosition | null>(person.currentMemberPosition);
  const [relationshipType, setRelationshipType] = useState<RelationshipType>("FRIEND");
  const [duration, setDuration] = useState<RelationshipDuration>("1_TO_3_YEARS");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!position) return;
    setSaving(true);
    setBusy("contribute");
    const result = await bridge.callTool(
      "contribute_trust",
      {
        personId: person.id,
        relationshipType,
        duration,
        position,
        mutationId: crypto.randomUUID(),
      },
      () => demoContribute(person.id, position),
    );
    const next = result.structuredContent?.person as PublicPersonContext | undefined;
    if (!result.isError && next) onSaved(next);
    setSaving(false);
    setBusy(null);
  };

  return (
    <div className="contribution-screen">
      <div className="shield-lock"><ShieldCheck size={42} /><LockKeyhole size={17} /></div>
      <p className="eyebrow">Private trust contribution</p>
      <h1>Do you know<br />{person.fullName}?</h1>
      <p className="intro">Your input is private and visible only as an anonymous aggregate within the network.</p>

      <div className="trust-options">
        {trustOptions.map((option) => (
          <button
            key={option.value}
            className={`trust-option trust-option--${option.tone} ${position === option.value ? "selected" : ""}`}
            onClick={() => setPosition(option.value)}
            aria-pressed={position === option.value}
          >
            <span className="gem-icon"><Gem size={24} /></span>
            <span><strong>{option.title}</strong><small>{option.description}</small></span>
            <ChevronRight size={20} />
          </button>
        ))}
      </div>

      {position && (
        <div className="relationship-fields">
          <label>How do you know him?
            <select value={relationshipType} onChange={(event) => setRelationshipType(event.target.value as RelationshipType)}>
              {Object.entries(relationshipLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>How long have you known him?
            <select value={duration} onChange={(event) => setDuration(event.target.value as RelationshipDuration)}>
              {Object.entries(durationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      )}

      <button className="gold-button" onClick={save} disabled={!position || saving}>
        <LockKeyhole size={16} /> {saving ? "Saving privately…" : "Save private response"}
      </button>
      <button className="text-button" onClick={onCancel}>Not this time</button>
      <p className="private-note"><LockKeyhole size={14} /> No written review is collected.</p>
    </div>
  );
}

function FlowerScreen({ flower, onWater, busy }: { flower: FlowerState; onWater: () => void; busy: boolean }) {
  return (
    <div className="flower-screen">
      <div className="eyebrow"><FloralMark small /> Your paper flower</div>
      <h1>{flower.name}</h1>
      <p>She grows with your presence<br />and positive impact.</p>
      <div className="flower-dome"><CrystalFlower /></div>
      <section className="care-card">
        <div>
          <h2>{flower.waterLevel < 75 ? "She needs your care" : "She is glowing"}</h2>
          <p>{flower.waterLevel < 75 ? "Come back to keep her alive." : "Your care is helping her bloom."}</p>
        </div>
        <div className="water-ring" style={{ "--level": `${flower.waterLevel * 3.6}deg` } as React.CSSProperties}>
          <span>{flower.waterLevel}%<small>Water level</small></span>
        </div>
        <button className="gold-button" onClick={onWater} disabled={busy || flower.waterLevel >= 100}>
          <Droplets size={18} /> {busy ? "Watering…" : flower.waterLevel >= 100 ? "Fully watered" : "Water now"}
        </button>
      </section>
      <div className="flower-stages" aria-label={`Flower level ${flower.level}`}>
        {Array.from({ length: 5 }, (_, index) => <span key={index} className={index < flower.level ? "grown" : ""}><Flower2 size={20} /></span>)}
      </div>
    </div>
  );
}

function AccountScreen({ chosenName }: { chosenName: string }) {
  return (
    <div className="account-screen">
      <div className="avatar avatar--member">{chosenName.slice(0, 1).toUpperCase()}</div>
      <p className="eyebrow">Private member</p>
      <h1>{chosenName}</h1>
      <div className="account-list">
        <div><ShieldCheck size={20} /><span><strong>Your access</strong><small>Active member · demo session</small></span><BadgeCheck size={18} /></div>
        <div><LockKeyhole size={20} /><span><strong>Privacy</strong><small>Your contributions are anonymous</small></span><BadgeCheck size={18} /></div>
        <div><Gem size={20} /><span><strong>Secure access</strong><small>Production passkey boundary not connected</small></span><Info size={18} /></div>
      </div>
      <p className="private-note"><LockKeyhole size={14} /> No public profile, followers, bio, or activity feed.</p>
    </div>
  );
}
