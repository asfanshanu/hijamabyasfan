"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { addDays, format, parseISO } from "date-fns";
import { getAppointments, updateAppointmentStatus } from "@/lib/actions/appointments";
import { getSlotsByDate, createAvailabilitySlot, deleteAvailabilitySlot } from "@/lib/actions/availability";
import { formatTime, getErrorMessage, splitIntoSlots } from "@/lib/utils";

type Status = "pending" | "confirmed" | "rescheduled" | "completed" | "cancelled" | "declined";

interface Slot {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
}

interface Appointment {
  id: string;
  full_name: string;
  phone_number: string;
  age: number | null;
  appointment_slot_id: string | null;
  session_note: string | null;
  status: Status;
  admin_note: string | null;
  created_at: string;
  availability_slots: Slot | null;
}

const card = "rounded-[14px] border border-[#E7DFD2] bg-white";
const h2 = "font-serif text-[30px] font-semibold leading-tight";
const pill = "min-h-11 rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-50";
const field = "w-full rounded-[10px] border border-line bg-white px-3 py-2.5 text-[15px] font-normal outline-none focus:border-clay";

const chip: Record<Status, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-[#F3E1D7] text-[#8A3F24]" },
  confirmed: { label: "Confirmed", className: "bg-ink text-ivory" },
  rescheduled: { label: "Rescheduled", className: "bg-ink text-ivory" },
  completed: { label: "Completed", className: "border border-[#D3C8B8] text-body" },
  cancelled: { label: "Cancelled", className: "text-quiet line-through" },
  declined: { label: "Declined", className: "text-quiet line-through" },
};

const filters: { label: string; match: Status[] | null }[] = [
  { label: "All", match: null },
  { label: "Pending", match: ["pending"] },
  { label: "Confirmed", match: ["confirmed", "rescheduled"] },
  { label: "Completed", match: ["completed"] },
  { label: "Cancelled", match: ["cancelled", "declined"] },
];

const when = (s: Slot | null) => (s ? `${format(parseISO(s.appointment_date), "EEE d MMM")}, ${formatTime(s.start_time)}` : "No time set");

export default function AdminToday() {
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [week, setWeek] = useState<{ date: string; slots: Slot[] }[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ date: format(new Date(), "yyyy-MM-dd"), from: "17:00", to: "20:00", length: 60 });

  const load = useCallback(async () => {
    try {
      const days = Array.from({ length: 7 }, (_, i) => format(addDays(new Date(), i), "yyyy-MM-dd"));
      const [all, ...slotsByDay] = await Promise.all([getAppointments(), ...days.map((d) => getSlotsByDate(d))]);
      setAppts(all as Appointment[]);
      setWeek(days.map((date, i) => ({ date, slots: slotsByDay[i] as Slot[] })));
    } catch (err) {
      setMsg({ ok: false, text: getErrorMessage(err, "Could not load your appointments.") });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const run = async (action: () => Promise<{ success: boolean; message?: string }>, okText: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await action();
      setMsg(res.success ? { ok: true, text: okText } : { ok: false, text: res.message || "That didn't work. Please try again." });
      await load();
    } catch (err) {
      setMsg({ ok: false, text: getErrorMessage(err, "That didn't work. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  const setStatus = (a: Appointment, status: Status, okText: string) => {
    if (status === "declined" && !confirm(`Decline ${a.full_name}'s request?`)) return;
    void run(() => updateAppointmentStatus(a.id, status), okText);
  };

  const addSlots = () => {
    const ranges = splitIntoSlots(form.from, form.to, form.length);
    if (ranges.length === 0) {
      setMsg({ ok: false, text: "The end time must be at least one slot after the start time." });
      return;
    }
    void run(async () => {
      const results = await Promise.all(ranges.map(([s, e]) => createAvailabilitySlot(form.date, s, e)));
      const failed = results.filter((r) => !r.success).length;
      return failed === 0
        ? { success: true }
        : { success: false, message: `${ranges.length - failed} added, ${failed} skipped (a slot already exists at that time).` };
    }, `${ranges.length} slot${ranges.length > 1 ? "s" : ""} added for ${format(parseISO(form.date), "EEE d MMM")}.`);
  };

  const today = format(new Date(), "yyyy-MM-dd");
  const monthStart = today.slice(0, 8) + "01";
  const bySlot = new Map(appts.filter((a) => a.appointment_slot_id && !["cancelled", "declined"].includes(a.status)).map((a) => [a.appointment_slot_id!, a]));
  const pending = appts.filter((a) => a.status === "pending").sort((a, b) => when(a.availability_slots).localeCompare(when(b.availability_slots)));
  const todaySlots = week.find((d) => d.date === today)?.slots ?? [];
  const stats = [
    { label: "New requests", value: pending.length, accent: true },
    { label: "Sessions today", value: todaySlots.filter((s) => ["confirmed", "rescheduled"].includes(bySlot.get(s.id)?.status ?? "")).length },
    { label: "Open slots this week", value: week.reduce((n, d) => n + d.slots.filter((s) => s.status === "available").length, 0) },
    { label: "Completed this month", value: appts.filter((a) => a.status === "completed" && (a.availability_slots?.appointment_date ?? "") >= monthStart).length },
  ];

  const q = query.trim().toLowerCase();
  const rows = appts.filter(
    (a) =>
      (!filters[filter].match || filters[filter].match!.includes(a.status)) &&
      (!q || a.full_name.toLowerCase().includes(q) || a.phone_number.includes(q)),
  );

  return (
    <main className="flex flex-col gap-10 px-5 pb-16 pt-8 md:px-12 md:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="text-sm text-quiet">{format(new Date(), "EEEE, d MMMM")}</div>
          <h1 className="mt-1 text-5xl font-medium leading-none">Welcome back, Asfan</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/" target="_blank" className="rounded-full border border-[#D3C8B8] px-5 py-3 text-sm font-semibold hover:border-ink">
            View website
          </Link>
          <a href="#slots" className="rounded-full bg-clay px-5 py-3 text-sm font-semibold text-white hover:bg-ink">
            + Add time slots
          </a>
        </div>
      </div>

      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`rounded-[12px] px-4 py-3 text-sm font-medium ${msg.ok ? "bg-sand text-ink" : "bg-[#F3E1D7] text-[#8A3F24]"}`}>
          {msg.text}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${card} px-6 py-5`}>
            <div className="text-[13px] text-quiet">{s.label}</div>
            <div className={`font-serif text-[44px] font-semibold leading-tight ${s.accent ? "text-clay" : ""}`}>{loading ? "–" : s.value}</div>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-4">
        <h2 className={h2}>New requests</h2>
        {pending.length === 0 ? (
          <p className={`${card} p-6 text-quiet`}>{loading ? "Loading…" : "All caught up. No requests waiting."}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pending.map((a) => (
              <div key={a.id} className={`${card} flex flex-col gap-3.5 p-6`}>
                <div className="flex justify-between gap-3">
                  <div>
                    <div className="text-[17px] font-semibold">{a.full_name}{a.age ? `, ${a.age}` : ""}</div>
                    <a href={`tel:${a.phone_number}`} className="text-sm text-quiet hover:text-clay">{a.phone_number}</a>
                  </div>
                  <span className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold ${chip.pending.className}`}>Pending</span>
                </div>
                <div className="text-sm font-semibold">{when(a.availability_slots)}</div>
                <div className={`rounded-[10px] bg-ivory px-3 py-2.5 text-sm ${a.session_note ? "text-body" : "text-quiet"}`}>
                  {a.session_note ? `“${a.session_note}”` : "No note"}
                </div>
                <div className="mt-auto flex gap-2.5">
                  <button type="button" disabled={busy} onClick={() => setStatus(a, "confirmed", `${a.full_name} approved.`)} className={`${pill} flex-1 bg-ink text-ivory hover:bg-clay`}>
                    Approve
                  </button>
                  <button type="button" disabled={busy} onClick={() => setStatus(a, "declined", `${a.full_name}'s request declined.`)} className={`${pill} flex-1 border border-[#D3C8B8] hover:border-ink`}>
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-6">
        <section className={`${card} flex min-w-0 flex-[1_1_340px] flex-col gap-2 p-7`}>
          <h2 className={`${h2} mb-2`}>Today</h2>
          {todaySlots.length === 0 && <p className="border-t border-[#E7DFD2] pt-4 text-quiet">{loading ? "Loading…" : "No slots today."}</p>}
          {todaySlots.map((s) => {
            const a = bySlot.get(s.id);
            return (
              <div key={s.id} className="flex items-center gap-4 border-t border-[#E7DFD2] py-3.5">
                <div className={`w-[72px] font-semibold ${a ? "" : "text-quiet"}`}>{formatTime(s.start_time)}</div>
                {a ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{a.full_name}</div>
                      <div className="truncate text-[13px] text-quiet">{chip[a.status].label}{a.session_note ? ` · ${a.session_note}` : ""}</div>
                    </div>
                    {["confirmed", "rescheduled"].includes(a.status) && (
                      <button type="button" disabled={busy} onClick={() => setStatus(a, "completed", `${a.full_name}'s session marked done.`)} className="min-h-10 rounded-full border border-[#D3C8B8] px-3.5 text-[13px] font-semibold hover:border-ink disabled:opacity-50">
                        Mark done
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex-1 text-sm text-quiet">Open slot</div>
                    <button type="button" disabled={busy} onClick={() => void run(() => deleteAvailabilitySlot(s.id), "Slot closed.")} className="text-[13px] font-semibold text-clay hover:underline disabled:opacity-50">
                      Close slot
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </section>

        <section id="slots" className={`${card} flex min-w-0 scroll-mt-6 flex-[2_1_520px] flex-col gap-5 p-7`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className={h2}>Time slots this week</h2>
            <div className="flex gap-3.5 text-[13px] text-quiet">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] border border-clay" />Open</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-ink" />Booked</span>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center text-xs sm:grid-cols-7">
            {week.map((d) => (
              <div key={d.date} className="flex flex-col gap-1.5">
                <div className="text-quiet">{format(parseISO(d.date), "EEE d")}</div>
                {d.slots.length === 0 && <div className="py-1.5 text-[#A79C8E]">Off</div>}
                {d.slots.map((s) =>
                  s.status === "available" ? (
                    <div key={s.id} className="rounded-lg border border-clay py-1.5 text-clay">{formatTime(s.start_time).replace(":00", "")}</div>
                  ) : (
                    <div key={s.id} className="rounded-lg bg-ink py-1.5 text-ivory">{formatTime(s.start_time).replace(":00", "")}</div>
                  ),
                )}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); addSlots(); }}
            className="flex flex-wrap items-end gap-3 rounded-[12px] bg-ivory p-4"
          >
            <label className="flex flex-[1_1_140px] flex-col gap-1.5 text-[13px] font-semibold text-body">
              Date
              <input type="date" required min={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} />
            </label>
            <label className="flex flex-[1_1_100px] flex-col gap-1.5 text-[13px] font-semibold text-body">
              From
              <input type="time" required value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} className={field} />
            </label>
            <label className="flex flex-[1_1_100px] flex-col gap-1.5 text-[13px] font-semibold text-body">
              To
              <input type="time" required value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} className={field} />
            </label>
            <label className="flex flex-[1_1_110px] flex-col gap-1.5 text-[13px] font-semibold text-body">
              Each slot
              <select value={form.length} onChange={(e) => setForm({ ...form, length: Number(e.target.value) })} className={field}>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
              </select>
            </label>
            <button type="submit" disabled={busy} className={`${pill} bg-clay text-white hover:bg-ink`}>
              Add slots
            </button>
          </form>
        </section>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className={h2}>All appointments</h2>
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((f, i) => (
              <button
                key={f.label}
                type="button"
                aria-pressed={filter === i}
                onClick={() => setFilter(i)}
                className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold ${filter === i ? "bg-ink text-ivory" : "border border-[#D3C8B8] hover:border-ink"}`}
              >
                {f.label}
              </button>
            ))}
            <input
              type="search"
              aria-label="Search by name or phone"
              placeholder="Search name or phone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-h-9 w-[200px] rounded-full border border-[#D3C8B8] bg-white px-3.5 text-sm outline-none focus:border-clay"
            />
          </div>
        </div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-[0.08em] text-quiet">
                <th scope="col" className="w-[26%] border-b border-[#E7DFD2] px-5 py-3.5 font-semibold">Client</th>
                <th scope="col" className="w-[16%] border-b border-[#E7DFD2] px-5 py-3.5 font-semibold">Phone</th>
                <th scope="col" className="w-[22%] border-b border-[#E7DFD2] px-5 py-3.5 font-semibold">Date &amp; time</th>
                <th scope="col" className="w-[14%] border-b border-[#E7DFD2] px-5 py-3.5 font-semibold">Status</th>
                <th scope="col" className="w-[22%] border-b border-[#E7DFD2] px-5 py-3.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-quiet">{loading ? "Loading…" : "No appointments match."}</td>
                </tr>
              )}
              {rows.map((a) => {
                const faded = ["cancelled", "declined"].includes(a.status);
                return (
                  <tr key={a.id} className="[&>*]:border-b [&>*]:border-[#E7DFD2] last:[&>*]:border-0">
                    <th scope="row" className={`px-5 py-4 font-semibold ${faded ? "text-quiet" : ""}`}>{a.full_name}</th>
                    <td className={`px-5 py-4 ${faded ? "text-quiet" : "text-body"}`}>{a.phone_number}</td>
                    <td className={`px-5 py-4 ${faded ? "text-quiet" : ""}`}>{when(a.availability_slots)}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${chip[a.status].className}`}>{chip[a.status].label}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {a.status === "pending" && (
                        <button type="button" disabled={busy} onClick={() => setStatus(a, "confirmed", `${a.full_name} approved.`)} className="font-semibold text-clay hover:underline">Approve</button>
                      )}
                      {["confirmed", "rescheduled"].includes(a.status) && (
                        <button type="button" disabled={busy} onClick={() => setStatus(a, "completed", `${a.full_name}'s session marked done.`)} className="font-semibold hover:text-clay">Mark done</button>
                      )}
                      {!faded && a.status !== "completed" && (
                        <Link href="/admin/appointments" className="ml-4 font-semibold text-quiet hover:text-ink">Reschedule</Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
