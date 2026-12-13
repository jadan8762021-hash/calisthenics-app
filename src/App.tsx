import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './supabase';
import { EXERCISES, GROUPS, exerciseById, type Exercise } from './data/exercises';
import { DAY_NAMES, DAY_SHORT, generateSchedule } from './schedule';
import type { ExerciseState, Profile, Schedule, Unit, WorkoutLog } from './types';

const GOAL_OPTIONS = [
  { value: 'iron-cross', label: 'Iron Cross' },
  { value: 'handstand-push-up', label: 'Handstand push-up' },
  { value: 'general-rings', label: 'General rings strength' },
];
const EQUIPMENT_OPTIONS = [
  { value: 'rings', label: 'Gymnastic rings' },
  { value: 'pulley', label: 'Pulley system (50/50 / counterweight)' },
  { value: 'forearm-supports', label: 'Forearm supports' },
];
const EXPERIENCE_OPTIONS = ['Beginner', 'Intermediate', 'Advanced'];

function fmt(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return n.toFixed(digits);
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(supabaseConfigured);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [states, setStates] = useState<Record<string, ExerciseState['status']>>({});
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [tab, setTab] = useState<'today' | 'schedule' | 'exercises' | 'iron-cross' | 'history' | 'profile'>('today');
  const [restLeft, setRestLeft] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const restRef = useRef<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadData = useCallback(async (uid: string) => {
    if (!supabase) return;
    setDataLoading(true);
    const [profileRes, logsRes, statesRes, scheduleRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('workout_logs').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(200),
      supabase.from('exercise_state').select('exercise_id,status').eq('user_id', uid),
      supabase.from('schedules').select('*').eq('user_id', uid).maybeSingle(),
    ]);
    setProfile((profileRes.data as Profile | null) ?? null);
    setLogs((logsRes.data as WorkoutLog[] | null) ?? []);
    const stateMap: Record<string, ExerciseState['status']> = {};
    for (const row of (statesRes.data as ExerciseState[] | null) ?? []) stateMap[row.exercise_id] = row.status;
    setStates(stateMap);
    setSchedule((scheduleRes.data as Schedule | null) ?? null);
    setDataLoading(false);
  }, []);

  useEffect(() => {
    if (user) void loadData(user.id);
    else {
      setProfile(null); setLogs([]); setStates({}); setSchedule(null);
    }
  }, [user, loadData]);

  const startRest = useCallback((seconds: number) => {
    if (restRef.current) window.clearInterval(restRef.current);
    setRestLeft(seconds);
    restRef.current = window.setInterval(() => {
      setRestLeft((s) => {
        if (s <= 1) {
          if (restRef.current) window.clearInterval(restRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }, []);

  const stopRest = () => {
    if (restRef.current) window.clearInterval(restRef.current);
    setRestLeft(0);
  };

  const logSet = useCallback(async (exercise: Exercise, values: { amount: number; weightUsed: number | null }) => {
    if (!supabase || !user) return;
    const bw = profile?.bodyweight ?? null;
    const unit = profile?.unit ?? 'lb';
    let setup: string | null = null;
    let effective: number | null = null;
    if (exercise.loadMode === 'iron-5050') {
      setup = '50/50 (belt weight)';
      if (bw && values.weightUsed !== null) effective = (bw + values.weightUsed) / 2;
    } else if (exercise.loadMode === 'iron-counterweight' || exercise.loadMode === 'counterweight') {
      setup = 'Counterweight (side weights)';
      if (bw && values.weightUsed !== null) effective = bw - values.weightUsed;
    } else if (exercise.loadMode === 'iron-full') {
      setup = 'Unassisted';
      effective = bw;
    }
    const percent = bw && effective !== null ? (effective / bw) * 100 : null;
    const { data, error } = await supabase.from('workout_logs').insert({
      user_id: user.id,
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      reps: exercise.kind === 'reps' ? values.amount : null,
      hold_seconds: exercise.kind === 'hold' ? values.amount : null,
      setup,
      weight_used: values.weightUsed,
      effective_load: effective,
      percent_bw: percent,
      unit,
    }).select('*').single();
    if (error) {
      setNotice(`Could not save set: ${error.message}`);
      return;
    }
    setLogs((prev) => [data as WorkoutLog, ...prev]);
    setNotice(`Logged ${exercise.name}. Rest timer started.`);
    const rest = exercise.id.includes('pullouts') || exercise.id.includes('half') ? 120
      : exercise.id.includes('negatives') ? 90
      : exercise.kind === 'hold' ? 60 : 90;
    startRest(rest);
  }, [user, profile, startRest]);

  const deleteLog = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('workout_logs').delete().eq('id', id);
    if (error) { setNotice(`Could not delete: ${error.message}`); return; }
    setLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const setStatus = async (exerciseId: string, status: ExerciseState['status']) => {
    if (!supabase || !user) return;
    setStates((prev) => ({ ...prev, [exerciseId]: status }));
    await supabase.from('exercise_state').upsert(
      { user_id: user.id, exercise_id: exerciseId, status },
      { onConflict: 'user_id,exercise_id' },
    );
  };

  if (authLoading) return <div className="center-screen">Loading…</div>;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">◎</span> Rings Strength</div>
        {user && profile && <div className="topbar-user">{profile.display_name}</div>}
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button className="ghost" onClick={() => setNotice(null)} aria-label="Dismiss">×</button>
        </div>
      )}

      {!user && <Landing onNotice={setNotice} />}

      {user && dataLoading && <div className="center-screen">Loading your training…</div>}

      {user && !dataLoading && !profile && (
        <ProfileForm
          user={user}
          initial={null}
          heading="Set up your profile"
          submitLabel="Save and start training"
          onSaved={(p) => { setProfile(p); setNotice(`Welcome, ${p.display_name}. Build your schedule next.`); setTab('schedule'); }}
          onNotice={setNotice}
        />
      )}

      {user && profile && (
        <>
          <main className="main">
            {tab === 'today' && (
              <TodayTab profile={profile} schedule={schedule} logs={logs} states={states}
                onLog={logSet} onStatus={setStatus} goSchedule={() => setTab('schedule')}
                goExercises={() => setTab('exercises')} />
            )}
            {tab === 'schedule' && (
              <ScheduleTab user={user} schedule={schedule} onSaved={(s) => { setSchedule(s); setNotice('Schedule saved.'); }} onNotice={setNotice} />
            )}
            {tab === 'exercises' && (
              <ExercisesTab profile={profile} logs={logs} states={states} onLog={logSet} onStatus={setStatus} />
            )}
            {tab === 'iron-cross' && (
              <IronCrossTab profile={profile} logs={logs} states={states} onLog={logSet} onStatus={setStatus} />
            )}
            {tab === 'history' && <HistoryTab logs={logs} onDelete={deleteLog} />}
            {tab === 'profile' && (
              <div>
                <ProfileForm user={user} initial={profile} heading="Your profile" submitLabel="Save profile"
                  onSaved={(p) => { setProfile(p); setNotice('Profile saved.'); }} onNotice={setNotice} />
                <button className="danger-outline" onClick={() => void supabase?.auth.signOut()}>Log out</button>
              </div>
            )}
          </main>
          <nav className="tabbar" aria-label="Main">
            {([
              ['today', 'Today'], ['schedule', 'Schedule'], ['exercises', 'Exercises'],
              ['iron-cross', 'Iron Cross'], ['history', 'History'], ['profile', 'Profile'],
            ] as const).map(([value, label]) => (
              <button key={value} className={tab === value ? 'tab active' : 'tab'} onClick={() => setTab(value)}>{label}</button>
            ))}
          </nav>
        </>
      )}

      {restLeft > 0 && (
        <div className="rest-timer" role="timer">
          <span>Rest {Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, '0')}</span>
          <button onClick={() => startRest(restLeft + 30)}>+30s</button>
          <button onClick={stopRest}>Done</button>
        </div>
      )}
    </div>
  );
}

function Landing({ onNotice }: { onNotice: (m: string) => void }) {
  return (
    <main className="main landing">
      <section className="hero">
        <p className="eyebrow">Gymnastic rings · Pulley progressions</p>
        <h1>Train the Iron Cross and handstand push-up, measurably.</h1>
        <p className="lede">
          A rings-first calisthenics app with a 50/50 and counterweight pulley load calculator,
          a seven-rung handstand push-up ladder, a personal progression schedule, and your own log.
        </p>
        <ul className="hero-points">
          <li>{EXERCISES.length} exercises: rings pull/push, core, legs, HSPU ladder, pulley balance, Iron Cross</li>
          <li>Know exactly what % of bodyweight you lifted on every pulley set</li>
          <li>Your name, schedule, and log — private to your account</li>
        </ul>
      </section>

      {!supabaseConfigured && (
        <section className="card setup-needed">
          <h2>Setup needed</h2>
          <p>
            This copy of the app is not connected to a database yet, so sign-up is disabled.
            The site owner needs to create a free Supabase project, run <code>supabase/schema.sql</code>,
            and set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> —
            see the README in the project repository for exact steps.
          </p>
        </section>
      )}

      {supabaseConfigured && <AuthCard onNotice={onNotice} />}

      <section className="card">
        <h2>Try the Iron Cross calculator</h2>
        <p className="muted">No account needed. Setup 1 (50/50): you lift (bodyweight + belt weight) ÷ 2.
          Setup 2 (counterweight): you lift bodyweight − total side weight.</p>
        <Calculator defaultBodyweight={180} unit="lb" />
      </section>

      <section>
        <h2>Exercise library</h2>
        {GROUPS.map((group) => (
          <div key={group} className="group-preview">
            <h3>{group}</h3>
            <p className="muted">{EXERCISES.filter((e) => e.group === group).map((e) => e.name).join(' · ')}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

function AuthCard({ onNotice }: { onNotice: (m: string) => void }) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage(null);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.href.split('#')[0] },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage('Account created. Check your email and click the confirmation link, then log in here.');
          setMode('login');
        } else {
          onNotice('Account created — welcome!');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!supabase || !email) { setMessage('Enter your email above first, then tap reset.'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.href.split('#')[0],
    });
    setMessage(error ? error.message : 'Password reset email sent. Check your inbox.');
  };

  return (
    <section className="card auth-card">
      <div className="segmented" role="tablist" aria-label="Account">
        <button className={mode === 'signup' ? 'seg active' : 'seg'} onClick={() => setMode('signup')}>Sign up</button>
        <button className={mode === 'login' ? 'seg active' : 'seg'} onClick={() => setMode('login')}>Log in</button>
      </div>
      <form onSubmit={submit} className="form">
        {mode === 'signup' && (
          <label>Your name
            <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="e.g. Dan" />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
            minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        {message && <p className="form-message" role="status">{message}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? 'Working…' : mode === 'signup' ? 'Create my account' : 'Log in'}
        </button>
      </form>
      {mode === 'login' && <button className="linklike" onClick={() => void reset()}>Forgot password?</button>}
    </section>
  );
}

function ProfileForm({ user, initial, heading, submitLabel, onSaved, onNotice }: {
  user: User;
  initial: Profile | null;
  heading: string;
  submitLabel: string;
  onSaved: (p: Profile) => void;
  onNotice: (m: string) => void;
}) {
  const metaName = (user.user_metadata?.display_name as string | undefined) ?? '';
  const [displayName, setDisplayName] = useState(initial?.display_name ?? metaName);
  const [bodyweight, setBodyweight] = useState(initial?.bodyweight?.toString() ?? '');
  const [unit, setUnit] = useState<Unit>(initial?.unit ?? 'lb');
  const [goals, setGoals] = useState<string[]>(initial?.goals ?? ['iron-cross']);
  const [equipment, setEquipment] = useState<string[]>(initial?.equipment ?? ['rings']);
  const [experience, setExperience] = useState(initial?.experience ?? 'Intermediate');
  const [busy, setBusy] = useState(false);

  const toggle = (list: string[], value: string, set: (v: string[]) => void) =>
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!supabase) return;
    setBusy(true);
    const profile: Profile = {
      id: user.id,
      display_name: displayName.trim() || 'Athlete',
      bodyweight: bodyweight ? Number(bodyweight) : null,
      unit, goals, equipment, experience,
    };
    const { error } = await supabase.from('profiles').upsert(profile, { onConflict: 'id' });
    setBusy(false);
    if (error) { onNotice(`Could not save profile: ${error.message}`); return; }
    onSaved(profile);
  };

  return (
    <main className="main">
      <section className="card">
        <h2>{heading}</h2>
        <form onSubmit={submit} className="form">
          <label>Display name
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </label>
          <div className="row">
            <label className="grow">Bodyweight
              <input type="number" inputMode="decimal" min="0" step="0.1" value={bodyweight}
                onChange={(e) => setBodyweight(e.target.value)} placeholder="e.g. 180" />
            </label>
            <label>Unit
              <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                <option value="lb">lb</option>
                <option value="kg">kg</option>
              </select>
            </label>
          </div>
          <fieldset>
            <legend>Goals</legend>
            {GOAL_OPTIONS.map((o) => (
              <label key={o.value} className="check">
                <input type="checkbox" checked={goals.includes(o.value)} onChange={() => toggle(goals, o.value, setGoals)} /> {o.label}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Equipment</legend>
            {EQUIPMENT_OPTIONS.map((o) => (
              <label key={o.value} className="check">
                <input type="checkbox" checked={equipment.includes(o.value)} onChange={() => toggle(equipment, o.value, setEquipment)} /> {o.label}
              </label>
            ))}
          </fieldset>
          <label>Experience level
            <select value={experience} onChange={(e) => setExperience(e.target.value)}>
              {EXPERIENCE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <button className="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        </form>
      </section>
    </main>
  );
}

type LogFn = (exercise: Exercise, values: { amount: number; weightUsed: number | null }) => Promise<void>;
type StatusFn = (exerciseId: string, status: ExerciseState['status']) => Promise<void>;

function TodayTab({ profile, schedule, logs, states, onLog, onStatus, goSchedule, goExercises }: {
  profile: Profile; schedule: Schedule | null; logs: WorkoutLog[];
  states: Record<string, ExerciseState['status']>; onLog: LogFn; onStatus: StatusFn;
  goSchedule: () => void; goExercises: () => void;
}) {
  const today = new Date().getDay();
  const session = schedule?.sessions.find((s) => s.day === today);
  const next = schedule?.sessions
    .map((s) => ({ ...s, inDays: (s.day - today + 7) % 7 || 7 }))
    .sort((a, b) => a.inDays - b.inDays)[0];
  const todayLogs = logs.filter((l) => new Date(l.created_at).toDateString() === new Date().toDateString());

  return (
    <div>
      <h2 className="page-title">Hey {profile.display_name} — {DAY_NAMES[today]}</h2>
      {!schedule && (
        <section className="card">
          <h3>No schedule yet</h3>
          <p className="muted">Pick your training days and goal emphasis and we will build your week.</p>
          <button className="primary" onClick={goSchedule}>Build my schedule</button>
        </section>
      )}
      {schedule && !session && (
        <section className="card">
          <h3>Rest day</h3>
          <p className="muted">Recovery is training too — tendons adapt on rest days.
            {next && <> Next session: <strong>{next.title}</strong> on {DAY_NAMES[next.day]}.</>}</p>
        </section>
      )}
      {session && (
        <section>
          <div className="card session-head">
            <p className="eyebrow">{session.focus}</p>
            <h3>{session.title}</h3>
            <p className="muted">{session.notes}</p>
          </div>
          {session.exerciseIds.map((id) => {
            const ex = exerciseById(id);
            return ex ? <ExerciseCard key={id} exercise={ex} profile={profile} logs={logs}
              status={states[id] ?? 'none'} onLog={onLog} onStatus={onStatus} /> : null;
          })}
        </section>
      )}
      <section className="card">
        <h3>Start a workout your way</h3>
        <p className="muted">Today's session above is just a suggested selection. The full library has all {EXERCISES.length} exercises — pick any of them, any day, and log your sets.</p>
        <button className="primary" onClick={goExercises}>Browse all {EXERCISES.length} exercises</button>
      </section>
      {todayLogs.length > 0 && (
        <section className="card">
          <h3>Logged today ({todayLogs.length} sets)</h3>
          <LogList logs={todayLogs.slice(0, 8)} />
        </section>
      )}
    </div>
  );
}

function ScheduleTab({ user, schedule, onSaved, onNotice }: {
  user: User; schedule: Schedule | null; onSaved: (s: Schedule) => void; onNotice: (m: string) => void;
}) {
  const [days, setDays] = useState<number[]>(schedule?.days ?? [1, 3, 5]);
  const [focus, setFocus] = useState(schedule?.focus ?? 'balanced');
  const [emphasis, setEmphasis] = useState(schedule?.goal_emphasis ?? 'iron-cross');
  const [busy, setBusy] = useState(false);
  const sessions = useMemo(() => generateSchedule(days, emphasis), [days, emphasis]);

  const toggleDay = (d: number) => setDays((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]);

  const save = async () => {
    if (!supabase) return;
    if (days.length === 0) { onNotice('Pick at least one training day.'); return; }
    setBusy(true);
    const payload: Schedule = { user_id: user.id, days: [...days].sort((a, b) => a - b), focus, goal_emphasis: emphasis, sessions };
    const { error } = await supabase.from('schedules').upsert(payload, { onConflict: 'user_id' });
    setBusy(false);
    if (error) { onNotice(`Could not save schedule: ${error.message}`); return; }
    onSaved(payload);
  };

  return (
    <div>
      <h2 className="page-title">Progression schedule</h2>
      <section className="card">
        <h3>Training days ({days.length} / week)</h3>
        <div className="day-picker">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button key={d} type="button" className={days.includes(d) ? 'day active' : 'day'} onClick={() => toggleDay(d)}>
              {DAY_SHORT[d]}
            </button>
          ))}
        </div>
        <div className="form">
          <label>Session focus
            <select value={focus} onChange={(e) => setFocus(e.target.value)}>
              <option value="balanced">Balanced strength + skills</option>
              <option value="strength">Max strength (lower reps, longer rests)</option>
              <option value="volume">Volume (more sets, moderate load)</option>
              <option value="skill">Skill practice (frequent, submaximal)</option>
            </select>
          </label>
          <label>Goal emphasis
            <select value={emphasis} onChange={(e) => setEmphasis(e.target.value)}>
              {GOAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>
        <p className="muted">Hard Iron Cross (straight-arm) sessions are automatically kept at least 48 hours apart;
          if your days force them closer, the extra session becomes light technique work.</p>
        <button className="primary" onClick={() => void save()} disabled={busy}>{busy ? 'Saving…' : 'Save schedule'}</button>
      </section>

      <section>
        <h3>Your week</h3>
        {sessions.length === 0 && <p className="muted">Pick at least one day above.</p>}
        {sessions.map((s) => (
          <article key={s.day} className="card">
            <p className="eyebrow">{DAY_NAMES[s.day]} · {s.focus}</p>
            <h4>{s.title}</h4>
            <p className="muted">{s.exerciseIds.map((id) => exerciseById(id)?.name ?? id).join(' · ')}</p>
            <p className="muted">{s.notes}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

function ExercisesTab({ profile, logs, states, onLog, onStatus }: {
  profile: Profile; logs: WorkoutLog[]; states: Record<string, ExerciseState['status']>; onLog: LogFn; onStatus: StatusFn;
}) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');
  const filtered = EXERCISES.filter((e) =>
    (group === 'All' || e.group === group) &&
    (e.name.toLowerCase().includes(query.toLowerCase()) || e.group.toLowerCase().includes(query.toLowerCase())));
  return (
    <div>
      <h2 className="page-title">Exercise library</h2>
      <p className="muted">Showing {filtered.length} of {EXERCISES.length} exercises. Choose any exercise below to start logging your workout — use the group buttons or search to narrow it down.</p>
      <input className="search" placeholder="Search exercises…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chips">
        {['All', ...GROUPS].map((g) => (
          <button key={g} className={group === g ? 'chip active' : 'chip'} onClick={() => setGroup(g)}>{g}</button>
        ))}
      </div>
      {filtered.map((ex) => (
        <ExerciseCard key={ex.id} exercise={ex} profile={profile} logs={logs}
          status={states[ex.id] ?? 'none'} onLog={onLog} onStatus={onStatus} />
      ))}
      {filtered.length === 0 && <p className="muted">No exercises match that search.</p>}
    </div>
  );
}

function IronCrossTab({ profile, logs, states, onLog, onStatus }: {
  profile: Profile; logs: WorkoutLog[]; states: Record<string, ExerciseState['status']>; onLog: LogFn; onStatus: StatusFn;
}) {
  const ironExercises = EXERCISES.filter((e) => e.group === 'Iron Cross');
  return (
    <div>
      <h2 className="page-title">Iron Cross</h2>
      <section className="card">
        <h3>Load calculator</h3>
        <p className="muted">
          Setup 1 · 50/50 (weight on the belt): effective load = (bodyweight + belt weight) ÷ 2 — add belt
          weight to make it harder. Setup 2 · counterweight (weights on the sides): effective load =
          bodyweight − total side weight — remove weight to make it harder.
        </p>
        <Calculator defaultBodyweight={profile.bodyweight ?? 180} unit={profile.unit} />
      </section>
      <section className="card">
        <h3>Training notes</h3>
        <ul className="notes">
          <li>Straight, locked elbows; arms toward horizontal at shoulder height; body vertical. Never drop into the cross.</li>
          <li>Progress in small steps (about 2.5-5 {profile.unit} of effective load) only when form is clean and elbows/biceps feel fine.</li>
          <li>Rest roughly 60-90s after negatives, 90-120s after half presses, 120-150s after full presses/pullouts, 60s after holds.</li>
          <li>Hard straight-arm sessions 2-3x per week, at least 48 hours apart. Tendons adapt slower than muscle.</li>
          <li>Optional forearm-support lever reference (if you use supports): 12 levels from 50% to 95% of full-cross
            difficulty — 50, 54, 58, 62, 66, 70, 74, 79, 83, 87, 91, 95% — as the support moves from elbow toward hand.</li>
        </ul>
      </section>
      {ironExercises.map((ex) => (
        <ExerciseCard key={ex.id} exercise={ex} profile={profile} logs={logs}
          status={states[ex.id] ?? 'none'} onLog={onLog} onStatus={onStatus} />
      ))}
    </div>
  );
}

function Calculator({ defaultBodyweight, unit }: { defaultBodyweight: number; unit: Unit }) {
  const [bw, setBw] = useState(defaultBodyweight);
  const [setup, setSetup] = useState<'5050' | 'counterweight'>('5050');
  const [weight, setWeight] = useState(0);

  const effective = setup === '5050' ? (bw + weight) / 2 : bw - weight;
  const percent = bw > 0 ? (effective / bw) * 100 : 0;

  return (
    <div>
      <div className="segmented" role="tablist" aria-label="Pulley setup">
        <button className={setup === '5050' ? 'seg active' : 'seg'} onClick={() => setSetup('5050')}>Setup 1 · 50/50</button>
        <button className={setup === 'counterweight' ? 'seg active' : 'seg'} onClick={() => setSetup('counterweight')}>Setup 2 · Counterweight</button>
      </div>
      <div className="row form">
        <label className="grow">Bodyweight ({unit})
          <input type="number" inputMode="decimal" min="0" step="0.1" value={bw}
            onChange={(e) => setBw(Number(e.target.value))} />
        </label>
        <label className="grow">{setup === '5050' ? `Belt weight (${unit})` : `Total side weight (${unit})`}
          <input type="number" inputMode="decimal" min="0" step="0.5" value={weight}
            onChange={(e) => setWeight(Number(e.target.value))} />
        </label>
      </div>
      <div className="calc-result">
        <div><span className="calc-num">{fmt(effective, 1)}</span><span className="muted"> {unit} effective load</span></div>
        <div><span className="calc-num">{fmt(percent, 1)}%</span><span className="muted"> of bodyweight</span></div>
        {setup === 'counterweight' && (
          <div className="muted">Load {fmt(weight / 2, 1)} {unit} per side.</div>
        )}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Milestone</th><th>Effective load</th><th>{setup === '5050' ? 'Belt weight needed' : 'Side weight needed (total / per side)'}</th></tr>
          </thead>
          <tbody>
            {[50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].map((pct) => {
              const targetLoad = (bw * pct) / 100;
              const needed = setup === '5050' ? targetLoad * 2 - bw : bw - targetLoad;
              return (
                <tr key={pct} className={Math.abs(percent - pct) < 2.5 ? 'highlight' : ''}>
                  <td>{pct}% BW</td>
                  <td>{fmt(targetLoad, 1)} {unit}</td>
                  <td>{setup === '5050'
                    ? `${fmt(Math.max(needed, 0), 1)} ${unit}`
                    : `${fmt(Math.max(needed, 0), 1)} / ${fmt(Math.max(needed, 0) / 2, 1)} ${unit}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ExerciseCard({ exercise, profile, logs, status, onLog, onStatus }: {
  exercise: Exercise; profile: Profile; logs: WorkoutLog[];
  status: ExerciseState['status']; onLog: LogFn; onStatus: StatusFn;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [weight, setWeight] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = logs.filter((l) => l.exercise_id === exercise.id);
  const bestAmount = mine.reduce((best, l) => Math.max(best, l.reps ?? l.hold_seconds ?? 0), 0);
  const bestPercent = mine.reduce((best, l) => Math.max(best, l.percent_bw ?? 0), 0);
  const needsWeight = exercise.loadMode !== 'none' && exercise.loadMode !== 'iron-full';
  const weightLabel = exercise.loadMode === 'iron-5050' ? `Belt weight (${profile.unit})`
    : `Total counterweight (${profile.unit})`;

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    setBusy(true);
    await onLog(exercise, { amount: amt, weightUsed: needsWeight ? Number(weight || 0) : null });
    setBusy(false);
    setAmount('');
  };

  return (
    <article className="card exercise">
      <button className="exercise-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>
          <strong>{exercise.name}</strong>
          <span className="muted block">{exercise.group} · Target {exercise.target}</span>
        </span>
        <span className="badges">
          {status !== 'none' && <span className={`badge ${status}`}>{status}</span>}
          {bestAmount > 0 && <span className="badge">Best {bestAmount}{exercise.kind === 'hold' ? 's' : ' reps'}{bestPercent > 0 ? ` · ${fmt(bestPercent, 0)}% BW` : ''}</span>}
          <span aria-hidden>{open ? '−' : '+'}</span>
        </span>
      </button>
      {open && (
        <div className="exercise-body">
          <p><strong>Form:</strong> {exercise.cues}</p>
          <p><strong>Scaling:</strong> {exercise.scaling}</p>
          {needsWeight && !profile.bodyweight && (
            <p className="form-message">Add your bodyweight in Profile so effective load and %BW can be calculated.</p>
          )}
          <form onSubmit={submit} className="row form log-form">
            <label className="grow">{exercise.kind === 'hold' ? 'Hold (seconds)' : 'Reps'}
              <input type="number" inputMode="numeric" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </label>
            {needsWeight && (
              <label className="grow">{weightLabel}
                <input type="number" inputMode="decimal" min="0" step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </label>
            )}
            <button className="primary log-btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Log set'}</button>
          </form>
          <div className="row status-row">
            <span className="muted">Status:</span>
            {(['none', 'working', 'mastered'] as const).map((s) => (
              <button key={s} className={status === s ? 'chip active' : 'chip'} onClick={() => void onStatus(exercise.id, s)}>
                {s === 'none' ? 'Not started' : s}
              </button>
            ))}
          </div>
          {mine.length > 0 && (
            <div>
              <h4>Recent</h4>
              <LogList logs={mine.slice(0, 5)} />
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function LogList({ logs, onDelete }: { logs: WorkoutLog[]; onDelete?: (id: string) => void }) {
  return (
    <ul className="log-list">
      {logs.map((l) => (
        <li key={l.id}>
          <span>
            <strong>{l.exercise_name}</strong>{' '}
            {l.reps !== null ? `${l.reps} reps` : `${l.hold_seconds ?? 0}s hold`}
            {l.setup && <span className="muted"> · {l.setup}</span>}
            {l.weight_used !== null && <span className="muted"> · {fmt(l.weight_used, 1)} {l.unit ?? ''} used</span>}
            {l.effective_load !== null && <span className="muted"> · {fmt(l.effective_load, 1)} {l.unit ?? ''} effective</span>}
            {l.percent_bw !== null && <span className="muted"> · {fmt(l.percent_bw, 1)}% BW</span>}
            <span className="muted block">{new Date(l.created_at).toLocaleString()}</span>
          </span>
          {onDelete && <button className="ghost danger" onClick={() => onDelete(l.id)} aria-label={`Delete ${l.exercise_name} set`}>Delete</button>}
        </li>
      ))}
    </ul>
  );
}

function HistoryTab({ logs, onDelete }: { logs: WorkoutLog[]; onDelete: (id: string) => Promise<void> }) {
  const bests = useMemo(() => {
    const map = new Map<string, { name: string; amount: number; kind: string; percent: number }>();
    for (const l of logs) {
      const amount = l.reps ?? l.hold_seconds ?? 0;
      const current = map.get(l.exercise_id);
      if (!current || amount > current.amount) {
        map.set(l.exercise_id, {
          name: l.exercise_name, amount,
          kind: l.reps !== null ? 'reps' : 's',
          percent: Math.max(current?.percent ?? 0, l.percent_bw ?? 0),
        });
      } else if (l.percent_bw && l.percent_bw > current.percent) {
        current.percent = l.percent_bw;
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [logs]);

  return (
    <div>
      <h2 className="page-title">History</h2>
      {logs.length === 0 && <section className="card"><p className="muted">No sets logged yet. Your first session starts the log.</p></section>}
      {bests.length > 0 && (
        <section className="card">
          <h3>Personal bests</h3>
          <ul className="log-list">
            {bests.map((b) => (
              <li key={b.name}><span><strong>{b.name}</strong> — {b.amount}{b.kind === 's' ? 's' : ' reps'}
                {b.percent > 0 && <span className="muted"> · best load {fmt(b.percent, 1)}% BW</span>}</span></li>
            ))}
          </ul>
        </section>
      )}
      {logs.length > 0 && (
        <section className="card">
          <h3>Recent sets</h3>
          <LogList logs={logs.slice(0, 50)} onDelete={(id) => void onDelete(id)} />
        </section>
      )}
    </div>
  );
}
