
import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, Bell, Bot, Camera, Check,
  ChevronRight, Clock3, Database, LayoutDashboard,
  RefreshCw, Search, Shield, Truck, Menu, X,
  CircleDot, Zap, Eye, Radio, CheckCircle2,
  Sparkles
} from "lucide-react";

import {
  getDashboard,
  getFrames,
  getAlerts,
  runDemo,
  askAnalyst,
  acknowledgeAlert
} from "./api";

function time(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

const NAV_ITEMS = [
  { label: "Overview", icon: LayoutDashboard, href: "#overview" },
  { label: "Activity Monitor", icon: Activity, href: "#activity" },
  { label: "Security Alerts", icon: Bell, href: "#alerts" },
  { label: "Frame Intelligence", icon: Database, href: "#frames" },
  { label: "AI Analyst", icon: Bot, href: "#analyst" }
];

function StatCard({ icon: Icon, label, value, color, subtitle }) {
  const colors = {
    violet: "bg-violet-50 text-violet-600",
    rose: "bg-rose-50 text-rose-600",
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600"
  };

  return (
    <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/60">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value ?? "—"}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-2xl p-3 ${colors[color]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title, description, action }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
          <Icon size={19} />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-2xl bg-violet-50 p-4 text-violet-400">
        <Icon size={27} />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function App() {
  const [dashboard, setDashboard] = useState(null);
  const [frames, setFrames] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const [query, setQuery] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  // Detect active section while scrolling
  useEffect(() => {
    const sections = NAV_ITEMS
      .map(item => document.querySelector(item.href))
      .filter(Boolean);

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort(
            (a, b) =>
              b.intersectionRatio - a.intersectionRatio
          );

        if (visible.length) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -65% 0px",
        threshold: [0, 0.1, 0.25, 0.5]
      }
    );

    sections.forEach(section => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  async function refresh(search = query) {
    try {
      setError("");

      const [d, f, a] = await Promise.all([
        getDashboard(),
        getFrames(search),
        getAlerts()
      ]);

      setDashboard(d);
      setFrames(f);
      setAlerts(a);
    } catch (e) {
      setError(e.message || "Unable to connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh("");
  }, []);

  async function demo() {
    setBusy(true);
    try {
      await runDemo();
      await refresh("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function searchFrames(e) {
    e.preventDefault();
    await refresh(query);
  }

  async function ask(e) {
    e.preventDefault();
    if (!question.trim()) return;

    setBusy(true);
    setAnswer("");

    try {
      const result = await askAnalyst(question);
      setAnswer(result.answer);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function ack(id) {
    try {
      await acknowledgeAlert(id);
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  const recentFrames = dashboard?.recent_frames || [];

  const vehicles = useMemo(
    () =>
      frames.filter(f =>
        (f.objects || []).some(x =>
          ["truck", "car", "vehicle", "bus", "bike"].includes(
            String(x).toLowerCase()
          )
        )
      ).length,
    [frames]
  );

  const openAlerts = alerts.filter(a => a.status === "open").length;

  function navigateTo(item) {
    setActiveSection(item.href.replace("#", ""));
    setMobileMenu(false);
    document.querySelector(item.href)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  const inputClass =
    "w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all duration-200 hover:border-violet-300 focus:border-violet-600 focus:bg-white focus:ring-4 focus:ring-violet-100 focus:shadow-md focus:shadow-violet-100";

  return (
    <div className="min-h-screen bg-[#F8F8FC] text-slate-800">

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-slate-100 bg-white transition-transform duration-300 lg:translate-x-0 ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[82px] items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-600 p-2.5 text-white shadow-lg shadow-violet-200">
              <Shield size={22} />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                AERIAL<span className="text-violet-600">GUARD</span>
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-[2px] text-slate-400">
                Intelligence Platform
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileMenu(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-5 py-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const active = activeSection === item.href.replace("#", "");

              return (
                <button
                  key={item.label}
                  onClick={() => navigateTo(item)}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "bg-violet-600 text-white shadow-lg shadow-violet-200"
                      : "text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                  }`}
                >
                  <Icon
                    size={18}
                    className={`transition-transform duration-200 ${
                      active ? "scale-110" : "group-hover:scale-110"
                    }`}
                  />

                  <span>{item.label}</span>

                  {item.label === "Security Alerts" && openAlerts > 0 && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-rose-100 text-rose-600"
                      }`}
                    >
                      {openAlerts}
                    </span>
                  )}

                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 p-4 text-white">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={17} />
              <span className="text-xs font-semibold">AI Intelligence</span>
            </div>
            <p className="text-sm font-semibold">Smart surveillance system</p>
            <p className="mt-1 text-xs leading-relaxed text-violet-100">
              Monitor activity, analyze frames and identify security risks.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-violet-100">
              <CircleDot size={12} />
              Prototype environment
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700">
              AG
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Security Admin</p>
              <p className="text-xs text-slate-400">Administrator</p>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE OVERLAY */}
      {mobileMenu && (
        <div
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* MAIN */}
      <div className="min-h-screen lg:pl-[260px]">

        {/* TOP NAVBAR */}
        <header className="sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-xs text-slate-400">Workspace / Dashboard</p>
              <h2 className="text-lg font-bold text-slate-900">
                Security Overview
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-emerald-700">
                System Online
              </span>
            </div>

            <button
              onClick={() => refresh()}
              disabled={loading || busy}
              title="Refresh dashboard"
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>

            <div className="relative rounded-xl bg-violet-50 p-2.5 text-violet-600">
              <Bell size={19} />
              {openAlerts > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] space-y-7 px-5 py-7 md:px-8 md:py-9">

          {/* HERO */}
          <section id="overview" className="scroll-mt-28 relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-700 p-6 text-white shadow-xl shadow-violet-100 md:p-9">
            <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[35px] border-white/10" />
            <div className="pointer-events-none absolute -bottom-36 right-52 h-72 w-72 rounded-full bg-white/5 blur-2xl" />

            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-violet-100">
                  <Sparkles size={13} />
                  AI-POWERED DRONE SECURITY
                </div>

                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                  Your Security.
                  <br />
                  <span className="text-violet-200">Intelligently Monitored.</span>
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-6 text-violet-100 md:text-base">
                  Monitor drone activity, analyze detected objects and identify
                  potential security threats from one intelligent workspace.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    onClick={demo}
                    disabled={busy}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50 disabled:opacity-60"
                  >
                    <Activity size={17} />
                    {busy ? "Processing..." : "Run Demo Analysis"}
                    <ChevronRight size={16} />
                  </button>

                  <button
                    onClick={() => navigateTo(NAV_ITEMS[1])}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                  >
                    <Eye size={17} />
                    View Activity
                  </button>
                </div>
              </div>

              <div className="hidden min-w-[220px] rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md md:block">
                <div className="flex items-center gap-2 text-violet-100">
                  <Radio size={17} />
                  <span className="text-xs font-semibold">MONITORING STATUS</span>
                </div>
                <p className="mt-5 text-3xl font-bold">ACTIVE</p>
                <p className="mt-1 text-xs text-violet-200">
                  Prototype monitoring workspace
                </p>
                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/20">
                  <div className="h-full w-full rounded-full bg-white" />
                </div>
                <p className="mt-2 text-[10px] text-violet-200">
                  Backend connection status is reflected by dashboard data.
                </p>
              </div>
            </div>
          </section>

          {/* ERROR */}
          {error && (
            <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertTriangle size={18} />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError("")} className="text-xs font-bold">
                Dismiss
              </button>
            </div>
          )}

          {/* STATS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Camera} label="Indexed Frames" value={dashboard?.total_frames} color="violet" subtitle="Total frames stored" />
            <StatCard icon={Bell} label="Total Alerts" value={dashboard?.total_alerts} color="rose" subtitle="Security events detected" />
            <StatCard icon={AlertTriangle} label="Open Alerts" value={dashboard?.open_alerts} color="blue" subtitle="Require review" />
            <StatCard icon={Truck} label="Vehicle Frames" value={vehicles} color="emerald" subtitle="In current search results" />
          </section>

          {/* ACTIVITY AND ALERTS */}
          <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">

            <div id="activity" className="scroll-mt-28 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
              <SectionTitle
                icon={Activity}
                title="Security Activity"
                description="Latest indexed frame events"
                action={
                  <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-600">
                    Recent Events
                  </span>
                }
              />

              <div className="space-y-3">
                {recentFrames.slice(0, 6).map(f => (
                  <div key={f.id} className="group flex gap-4 rounded-xl border border-slate-100 p-4 transition-all duration-200 hover:border-violet-200 hover:bg-violet-50/40">
                    <div className="h-fit rounded-xl bg-violet-50 p-3 text-violet-600 group-hover:bg-violet-100">
                      <Camera size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-800">
                          {f.event_type || "Frame detected"}
                        </h4>
                        <span className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock3 size={12} />
                          {time(f.captured_at)}
                        </span>
                      </div>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {f.analysis || f.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(f.objects || []).map(o => (
                          <span key={o} className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-semibold capitalize text-slate-600">
                            {o}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                {!recentFrames.length && (
                  <EmptyState icon={Camera} title="No activity available" description="Run the demo analysis to populate recent frame events." />
                )}
              </div>
            </div>

            <div id="alerts" className="scroll-mt-28 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
              <SectionTitle
                icon={AlertTriangle}
                title="Security Alerts"
                description="Threats requiring attention"
                action={
                  <span className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-600">
                    {openAlerts} Open
                  </span>
                }
              />

              <div className="space-y-3">
                {alerts.slice(0, 6).map(a => (
                  <div key={a.id} className="rounded-xl border border-rose-100/80 bg-gradient-to-br from-white to-rose-50/40 p-4 transition hover:shadow-md hover:shadow-rose-100/40">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="rounded-lg bg-rose-100 p-2 text-rose-600">
                          <AlertTriangle size={16} />
                        </div>
                        <h4 className="text-sm font-semibold text-slate-800">{a.title}</h4>
                      </div>
                      <span className="rounded-md bg-rose-100 px-2 py-1 text-[9px] font-bold uppercase text-rose-600">
                        {a.severity}
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-5 text-slate-500">{a.message}</p>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-rose-100 pt-3">
                      <span className="text-[10px] text-slate-400">{time(a.created_at)}</span>

                      {a.status === "open" ? (
                        <button onClick={() => ack(a.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-violet-700">
                          <Check size={13} /> Acknowledge
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          <CheckCircle2 size={14} /> Acknowledged
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {!alerts.length && (
                  <EmptyState icon={Shield} title="All clear" description="No security alerts have been recorded." />
                )}
              </div>
            </div>
          </section>

          {/* FRAME INDEX */}
          <section id="frames" className="scroll-mt-28 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-6">
            <SectionTitle
              icon={Database}
              title="Frame Intelligence"
              description="Search and explore indexed drone frames"
              action={
                <span className="hidden rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 sm:block">
                  {frames.length} Results
                </span>
              }
            />

            <form onSubmit={searchFrames} className="mb-5 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-500" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search person, truck, car, gate..."
                  className={`${inputClass} pl-11`}
                />
              </div>

              <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-100 transition hover:-translate-y-0.5 hover:bg-violet-700">
                <Search size={16} />
                Search Frames
              </button>
            </form>

            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-4">Captured At</th>
                    <th className="px-4 py-4">Event Type</th>
                    <th className="px-4 py-4">Detected Objects</th>
                    <th className="px-4 py-4">Description</th>
                    <th className="px-4 py-4">Altitude</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {frames.map(f => (
                    <tr key={f.id} className="transition hover:bg-violet-50/40">
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">{time(f.captured_at)}</td>
                      <td className="px-4 py-4">
                        <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700">
                          {f.event_type || "General"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1">
                          {(f.objects || []).map(o => (
                            <span key={o} className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{o}</span>
                          ))}
                        </div>
                      </td>
                      <td className="max-w-sm px-4 py-4 text-xs leading-5 text-slate-500">{f.description}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-600">
                        {f.altitude_m ?? "—"} m
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!frames.length && (
                <EmptyState icon={Database} title="No matching frames" description="Try a different search term or run the demo scenario." />
              )}
            </div>
          </section>

          {/* AI ANALYST */}
          <section id="analyst" className="scroll-mt-28 overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
            <div className="grid lg:grid-cols-[1fr_1.2fr]">
              <div className="bg-gradient-to-br from-violet-700 to-indigo-700 p-7 text-white md:p-9">
                <div className="mb-5 inline-flex rounded-2xl bg-white/15 p-3">
                  <Bot size={26} />
                </div>

                <p className="text-xs font-semibold uppercase tracking-[2px] text-violet-200">
                  Intelligent Assistant
                </p>

                <h3 className="mt-3 text-2xl font-bold">
                  Ask Your AI
                  <br /> Security Analyst
                </h3>

                <p className="mt-3 max-w-sm text-sm leading-6 text-violet-100">
                  Ask questions about detected objects, suspicious activities,
                  timestamps and security alerts.
                </p>

                <div className="mt-7 flex items-center gap-2 text-xs text-violet-100">
                  <Zap size={15} />
                  Powered by AI analysis
                </div>
              </div>

              <div className="p-6 md:p-9">
                <form onSubmit={ask}>
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Your question
                  </label>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      value={question}
                      onChange={e => setQuestion(e.target.value)}
                      placeholder="e.g. Show all truck events"
                      className={inputClass}
                    />

                    <button
                      disabled={busy}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-100 transition hover:-translate-y-0.5 hover:bg-violet-700 disabled:opacity-50"
                    >
                      {busy ? "Thinking..." : "Ask Analyst"}
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </form>

                <div className="mt-5">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Suggested questions
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {[
                      "Show all truck events",
                      "What objects were detected?",
                      "Show all person events",
                      "Summarize today's activity"
                    ].map(q => (
                      <button
                        key={q}
                        onClick={() => setQuestion(q)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-medium text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {answer && (
                  <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50/60 p-4">
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold text-violet-700">
                      <Sparkles size={15} />
                      AI Analyst Response
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {answer}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* FOOTER */}
          <footer className="flex flex-col justify-between gap-3 border-t border-slate-200 py-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <p>© 2026 AerialGuard Intelligence Platform</p>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Prototype environment · Simulated telemetry
            </div>
          </footer>

        </main>
      </div>
    </div>
  );
}
