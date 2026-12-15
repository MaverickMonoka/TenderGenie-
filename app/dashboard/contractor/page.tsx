"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabaseBrowserClient as db } from "@/lib/supabase/client";
import { checks, pending, reviewLines } from "@/lib/contractor";
import { screenOpportunity } from "@/lib/tender-fit";

type Company = NonNullable<Parameters<typeof screenOpportunity>[1]> & {
  id: string;
  name: string;
  readiness_checks: string[];
};
type Bid = {
  id: string;
  title: string;
  buyer_name: string | null;
  province: string | null;
  categories: string[];
  closing_at: string | null;
  status: string;
  reference_number: string | null;
  required_cidb_grading: string | null;
  estimated_value: number | null;
};
type Project = {
  id: string;
  name: string;
  client: string | null;
  contract_value: number;
  progress_percent: number | null;
  tender_id: string | null;
  status: string;
  updated_at: string;
};
const field = "block w-full mt-1 rounded-lg p-2 border text-base font-normal";
const action =
  "rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800";
const link = "font-semibold text-blue-700 underline underline-offset-4";
const currency = (n: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(
    n,
  );
const date = (s: string | null) =>
  s
    ? new Date(s).toLocaleString("en-ZA", {
        timeZone: "Africa/Johannesburg",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " SAST"
    : "Deadline unknown";
const tabs = ["Bids", "Projects", "Readiness", "Assistant"];
const projectFields =
  "id,name,client,contract_value,progress_percent,tender_id,status,updated_at";

export default function Hub() {
  const [companies, setCompanies] = useState<Company[]>([]),
    [company, setCompany] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    async function init() {
      const { data, error } = await db()
        .from("companies")
        .select(
          "id,name,readiness_checks,service_categories,cidb_categories,cidb_grade,csd_number,bbbee_level,bbbee_expiry_date",
        )
        .order("created_at");
      if (error) throw error;
      if (!live) return;
      const rows = (data || []) as Company[];
      setCompanies(rows);
      setCompany(
        (
          rows.find(
            (c) => c.id === new URLSearchParams(location.search).get("company"),
          ) || rows[0]
        )?.id || "",
      );
      if (!rows.length) setError("Create a company profile first.");
    }
    init().catch(() => {
      if (live)
        setError(
          "Could not load contractor profiles. Check your connection and permissions.",
        );
    });
    return () => {
      live = false;
    };
  }, []);
  const c = companies.find((x) => x.id === company);
  if (!c)
    return (
      <div className="p-6">
        {error || "Loading contractor hub…"}{" "}
        {error && (
          <Link href="/dashboard/company" className={link}>
            Company profile
          </Link>
        )}
      </div>
    );
  return (
    <main className="mx-auto max-w-7xl p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-sm text-blue-700 font-bold">
            TenderGenie / Delivery
          </p>
          <h1 className="text-3xl font-black tracking-tight">Contractor hub</h1>
        </div>
        <select
          aria-label="Company"
          className="border p-2 rounded-lg"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        >
          {companies.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </header>
      <Portfolio
        key={company}
        c={c}
        update={(done) =>
          setCompanies((prev) =>
            prev.map((x) =>
              x.id === company ? { ...x, readiness_checks: done } : x,
            ),
          )
        }
      />
    </main>
  );
}

function Portfolio({
  c,
  update,
}: {
  c: Company;
  update: (v: string[]) => void;
}) {
  const [bids, setBids] = useState<Bid[]>([]),
    [projects, setProjects] = useState<Project[]>([]);
  const [tab, show] = useState("Bids"),
    [query, search] = useState(""),
    [selected, select] = useState(""),
    [edit, setEdit] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [notice, say] = useState(""),
    [failure, fail] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [matched, filter] = useState(false),
    [now, setNow] = useState(Date.now);
  const missing = pending(c.readiness_checks);
  const root = "?company=" + c.id;
  const bid = bids.find((b) => b.id === selected);
  const url = root + (bid ? "&bid=" + bid.id : "");
  useEffect(() => {
    let live = true;
    async function load() {
      const [a, b] = await Promise.all([
        db()
          .from("tenders")
          .select(
            "id,title,buyer_name,province,categories,closing_at,status,reference_number,required_cidb_grading,estimated_value",
          )
          .eq("company_id", c.id)
          .is("deleted_at", null)
          .order("closing_at", { nullsFirst: false }),
        db()
          .from("live_projects")
          .select(projectFields)
          .eq("company_id", c.id)
          .order("updated_at", { ascending: false }),
      ]);
      if (!live) return;
      if (a.error || b.error) throw Error();
      const rows = (a.data || []) as Bid[];
      setBids(rows);
      setProjects((b.data || []) as Project[]);
      const initial = rows.find(
        (x) => x.id === new URLSearchParams(location.search).get("bid"),
      );
      if (initial) {
        select(initial.id);
        show(initial.status === "awarded" ? "Projects" : "Assistant");
      }
      setLoading(false);
    }
    load().catch(() => {
      if (live) fail("Could not load bids or projects. Refresh to retry.");
    });
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [c.id]);
  if (failure) return <p role="alert">{failure}</p>;
  if (loading) return <p>Loading bids and delivery records…</p>;
  const open = bids.filter(
    (b) =>
      ![
        "submitted",
        "awarded",
        "closed",
        "no_bid",
        "cancelled",
        "unsuccessful",
      ].includes(b.status) &&
      (!b.closing_at || Date.parse(b.closing_at) > now),
  );
  const due = open.filter(
    (b) => b.closing_at && Date.parse(b.closing_at) <= now + 604800000,
  );
  const active = projects.filter(
    (p) =>
      !["completed", "cancelled", "closed"].includes(p.status) &&
      p.progress_percent !== 100,
  );
  const ranked = (dueOnly ? due : open)
    .map((b) => ({
      b,
      fit: screenOpportunity(
        {
          title: [b.title, b.required_cidb_grading].join(" "),
          categories: b.categories || [],
        },
        c,
      ),
    }))
    .filter(
      ({ b, fit }) =>
        (!matched || fit.relevant) &&
        [
          b.title,
          b.buyer_name,
          b.reference_number,
          b.province,
          b.required_cidb_grading,
          ...(b.categories || []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.fit.score - a.fit.score);
  const awards = bids.filter(
    (b) =>
      b.status === "awarded" && !projects.some((p) => p.tender_id === b.id),
  );
  const award = awards.find((x) => x.id === selected);
  async function toggle(id: string) {
    setBusy(true);
    say("");
    const old = c.readiness_checks;
    const done = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
    try {
      const { error } = await db()
        .from("companies")
        .update({ readiness_checks: done })
        .eq("id", c.id)
        .eq("readiness_checks", "{" + old.join(",") + "}")
        .select("id")
        .single();
      if (error) throw error;
      update(done);
      say("Checklist saved.");
    } catch {
      say(
        "Update failed. Owners and admins can edit. Refresh if another person changed this checklist.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const progress = Number(f.get("progress"));
    const data = {
      name: String(f.get("name")).trim(),
      client: String(f.get("client")).trim(),
      contract_value: Number(f.get("value")),
      progress_percent: progress,
      updated_at: new Date().toISOString(),
      status:
        progress === 100
          ? "completed"
          : edit && !["setup", "completed"].includes(edit.status)
            ? edit.status
            : "active",
    };
    if (!data.name || !Number.isFinite(data.contract_value))
      return say("Check the name and value.");
    setBusy(true);
    say("");
    try {
      const table = db().from("live_projects");
      const request = edit
        ? table
            .update(data)
            .eq("company_id", c.id)
            .eq("id", edit.id)
            .eq("updated_at", edit.updated_at)
        : table.insert({
            ...data,
            company_id: c.id,
            tender_id: award?.id || null,
          });
      const { data: row, error } = await request.select(projectFields).single();
      if (error) throw error;
      setProjects((prev) => [
        row as Project,
        ...prev.filter((p) => p.id !== row.id),
      ]);
      setEdit(null);
      select("");
      say("Project saved.");
      (e.target as HTMLFormElement).reset();
    } catch {
      say(
        "Could not save. Check your project role and refresh to check for newer changes or an existing award.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          [open.length, "Open bids", "Bids"],
          [due.length, "Due in 7 days", "Bids"],
          [
            100 - missing.length * 20 + "%",
            "Self-assessed readiness",
            "Readiness",
          ],
          [active.length, "Active projects", "Projects"],
        ].map(([n, label, to]) => (
          <button
            key={label}
            className="tg-panel text-left"
            onClick={() => {
              show(String(to));
              search("");
              filter(false);
              setDueOnly(label === "Due in 7 days");
              say("");
            }}
          >
            <strong className="block text-3xl font-black text-blue-700">
              {n}
            </strong>
            <span className="text-sm">{label}</span>
          </button>
        ))}
      </div>
      <nav className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-blue-800 p-1 mb-5">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              show(t);
              say("");
            }}
            className={
              "rounded-lg py-3 font-bold " +
              (tab === t
                ? "bg-white text-blue-800"
                : "text-white hover:bg-blue-700")
            }
          >
            {t}
          </button>
        ))}
      </nav>
      {notice && (
        <p role="status" className="mb-4 rounded-lg bg-blue-50 p-3">
          {notice}
        </p>
      )}
      {tab === "Bids" && (
        <section className="tg-panel">
          <div className="flex flex-wrap justify-between gap-3">
            <h2 className="font-bold text-xl">
              Recommended from your register
            </h2>
            <Link className={link} href={"/dashboard/tenders" + root}>
              Find and save tenders
            </Link>
          </div>
          <input
            className={field}
            type="search"
            aria-label="Search register"
            placeholder="Title, reference, buyer, province or CIDB"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <label className="my-4 block">
            <input
              type="checkbox"
              checked={matched}
              onChange={(e) => filter(e.target.checked)}
            />{" "}
            Only service or CIDB matches
          </label>
          <label className="mb-4 block">
            <input
              type="checkbox"
              checked={dueOnly}
              onChange={(e) => setDueOnly(e.target.checked)}
            />{" "}
            Due in 7 days
          </label>
          {!ranked.length && <p>No open bids match this view.</p>}
          {ranked.map(({ b, fit }) => (
            <article key={b.id} className="border-t py-5 space-y-2 break-words">
              <p className="text-sm font-semibold text-blue-700">
                {fit.relevant ? "Profile match" : "Review fit"} ·{" "}
                {date(b.closing_at)}
              </p>
              <h3 className="font-bold text-lg">{b.title}</h3>
              <p>
                {[
                  b.buyer_name,
                  b.province,
                  b.required_cidb_grading,
                  b.estimated_value != null ? currency(b.estimated_value) : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="text-sm">
                {fit.cidb} {fit.matches.join(", ")}
              </p>
              <div className="flex gap-5 flex-wrap">
                <button
                  className={action}
                  onClick={() => {
                    select(b.id);
                    show("Assistant");
                  }}
                >
                  Review bid
                </button>
                <Link
                  className={link + " self-center"}
                  href={"/dashboard/estimating" + root + "&bid=" + b.id}
                >
                  Price BOQ
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
      {tab === "Projects" && (
        <div className="grid gap-5 lg:grid-cols-2 items-start">
          <section className="tg-panel">
            <h2 className="font-bold text-xl">Project portfolio</h2>
            <p className="my-3">
              Active contract value ·{" "}
              <b>
                {currency(
                  active.reduce((n, p) => n + Number(p.contract_value), 0),
                )}
              </b>
            </p>
            {!projects.length && (
              <p>Add your first project or select an awarded tender.</p>
            )}
            {projects.map((p) => (
              <article key={p.id} className="border-t py-4">
                <h3 className="font-bold">{p.name}</h3>
                <p>
                  {p.client} · {currency(p.contract_value)}
                </p>
                <progress
                  aria-label={p.name}
                  className="w-full accent-blue-600"
                  max="100"
                  value={p.progress_percent ?? 0}
                />
                <div className="flex items-center justify-between">
                  <span>
                    {p.progress_percent == null
                      ? "Progress unknown"
                      : p.progress_percent + "%"}{" "}
                    · {p.status}
                  </span>
                  <button
                    className={link}
                    disabled={busy}
                    onClick={() => {
                      setEdit(p);
                      requestAnimationFrame(() =>
                        document
                          .getElementById("project-form")
                          ?.scrollIntoView({ block: "start" }),
                      );
                      say("");
                    }}
                  >
                    Edit project
                  </button>
                </div>
              </article>
            ))}
          </section>
          <form
            id="project-form"
            key={edit?.id || award?.id || "new"}
            onSubmit={save}
            className="tg-panel space-y-4"
          >
            <h2 className="font-bold text-xl">
              {edit ? "Update project" : "Add project"}
            </h2>
            {!edit && (
              <label className="block">
                Award
                <select
                  className={field}
                  value={award?.id || ""}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="">Standalone project</option>
                  {awards.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block">
              Project name
              <input
                className={field}
                name="name"
                required
                defaultValue={edit?.name || award?.title}
              />
            </label>
            <label className="block">
              Client
              <input
                className={field}
                name="client"
                defaultValue={edit?.client ?? award?.buyer_name ?? ""}
              />
            </label>
            <label className="block">
              Contract value (ZAR)
              <input
                className={field}
                name="value"
                type="number"
                min="0"
                step=".01"
                required
                defaultValue={
                  edit?.contract_value ?? award?.estimated_value ?? ""
                }
              />
            </label>
            <label className="block">
              Complete (%)
              <input
                className={field}
                name="progress"
                type="number"
                min="0"
                max="100"
                required
                defaultValue={edit?.progress_percent ?? 0}
              />
            </label>
            <button disabled={busy} className={action}>
              Save project
            </button>{" "}
            {edit && (
              <button
                type="button"
                className={link}
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>
            )}
          </form>
        </div>
      )}
      {tab === "Readiness" && (
        <section className="tg-panel space-y-4">
          <h2 className="text-xl font-bold">
            Company evidence · {missing.length} outstanding
          </h2>
          <p>
            Owners and admins can mark documents they have checked. Confirm
            expiry and each tender’s requirements separately.
          </p>
          {Object.entries(checks).map(([id, name]) => (
            <label key={id} className="flex items-center gap-3 py-3 border-t">
              <input
                type="checkbox"
                className="h-5 w-5 accent-blue-700"
                checked={c.readiness_checks.includes(id)}
                disabled={busy}
                onChange={() => toggle(id)}
              />
              {name}
            </label>
          ))}
          <Link className={link} href={"/dashboard/documents" + root}>
            Open document vault
          </Link>
        </section>
      )}
      {tab === "Assistant" && (
        <section className="tg-panel space-y-4">
          <h2 className="font-bold text-xl">Bid assistant</h2>
          <label className="block">
            Registered tender
            <select
              className={field}
              value={selected}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Select a tender</option>
              {bids.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <Assistant key={selected} c={c} bid={bid} now={now} />
          <div className="flex flex-wrap gap-5">
            <Link href={"/dashboard/documents" + root} className={link}>
              Extract PDF with AI
            </Link>
            <Link className={link} href={"/dashboard/estimating" + url}>
              Open estimator
            </Link>
            <Link className={link} href={"/dashboard/compliance" + url}>
              Review evidence
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

function Assistant({ c, bid, now }: { c: Company; bid?: Bid; now: number }) {
  const [prompt, setPrompt] = useState(""),
    [answer, setAnswer] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  async function ask(task: string) {
    const lines: string[] = [];
    const gaps = pending(c.readiness_checks);
    const checklist = /check|compli|document|ready|readiness/i.test(task);
    const pricing = /boq|price|pricing|rate|cost|risk/i.test(task);
    if (!bid && !checklist) {
      setAnswer([
        "Choose a registered tender to analyse or request a company checklist.",
      ]);
      return;
    }
    setBusy(true);
    try {
      if (checklist)
        lines.push(
          ...(gaps.length
            ? gaps.map((g) => "Check " + g)
            : [
                "Company checklist complete. Verify the tender’s specific returnables.",
              ]),
        );
      if (bid) {
        const fit = screenOpportunity(
          {
            title: [bid.title, bid.required_cidb_grading].join(" "),
            categories: bid.categories || [],
          },
          c,
        );
        if (!pricing && !checklist)
          lines.push(
            bid.title + " · " + bid.status,
            (bid.closing_at && Date.parse(bid.closing_at) <= now
              ? "Deadline passed · "
              : "Closing · ") + date(bid.closing_at),
            fit.cidb,
            fit.csd,
            fit.bee,
            "Service matches: " + (fit.matches.join(", ") || "none identified"),
            gaps.length + " outstanding company checks.",
          );
        if (!pricing || checklist) {
          const { data, error } = await db()
            .from("eligibility_checks")
            .select("criterion,result")
            .eq("company_id", c.id)
            .eq("tender_id", bid.id);
          if (error) throw error;
          if (!data?.length)
            lines.push(
              "No eligibility checks recorded. Review the original returnables.",
            );
          else
            for (const item of data)
              lines.push(
                String(item.criterion || "Eligibility check") +
                  " · " +
                  String(item.result || "Review"),
              );
        }
        if (pricing) {
          const { data, error } = await db()
            .from("boq_projects")
            .select("id,name")
            .eq("company_id", c.id)
            .eq("tender_id", bid.id)
            .order("created_at", { ascending: false })
            .limit(1);
          if (error) throw error;
          if (!data?.length)
            lines.push(
              "No linked estimate. Open the estimator and save a BOQ for this tender.",
            );
          else {
            const result = await db()
              .from("boq_items")
              .select("description,quantity,unit_rate,rate_basis", {
                count: "exact",
              })
              .eq("company_id", c.id)
              .eq("boq_project_id", data[0].id);
            if (result.error) throw result.error;
            lines.push(
              "Latest BOQ · " + data[0].name,
              ...reviewLines(result.data || []),
            );
            if ((result.count || 0) > (result.data || []).length)
              lines.push("Partial review. More lines exist than were loaded.");
          }
        }
      }
      setAnswer(lines);
    } catch {
      setAnswer([...lines, "Review incomplete. Check access and retry."]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className="text-sm">
        These checks use saved records and fixed rules. Verify findings against
        the original bid pack.
      </p>
      <div className="flex flex-wrap gap-2">
        {["Analyse tender", "Build checklist", "Review BOQ risks"].map((t) => (
          <button
            className={action}
            disabled={busy}
            key={t}
            onClick={() => ask(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(prompt);
        }}
      >
        <input
          className={field + " flex-1"}
          aria-label="Review request"
          required
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about fit, checklist or pricing"
        />
        <button disabled={busy} className={link}>
          Run checks
        </button>
      </form>
      <ul aria-live="polite" className="list-disc pl-5 space-y-2">
        {busy ? (
          <li>Checking records…</li>
        ) : (
          answer.map((s, i) => <li key={i}>{s}</li>)
        )}
      </ul>
    </>
  );
}
