"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format, parseISO } from "date-fns";
import Eyebrow from "./Eyebrow";
import { formatTime } from "@/lib/utils";

const bookingSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name"),
  phoneNumber: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
  age: z.string().optional().refine((val) => !val || (parseInt(val, 10) >= 12 && parseInt(val, 10) <= 100), {
    message: "Age must be between 12 and 100",
  }),
  sessionNote: z.string().max(300, "Keep it under 300 characters").optional(),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

export interface TimeSlot {
  id: string;
  appointment_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string;
  status: "available" | "reserved" | "booked" | "unavailable";
}

interface BookingProps {
  availableSlots?: TimeSlot[];
  onRequestBooking: (values: BookingFormValues & { slotId: string }) => Promise<{ success: boolean; message?: string }>;
  whatsappHref?: string;
}

const inputClass =
  "w-full rounded-[10px] border border-line bg-white px-3.5 py-3 text-base font-normal text-ink outline-none focus:border-clay focus:ring-2 focus:ring-clay/20";

export default function Booking({ availableSlots = [], onRequestBooking, whatsappHref }: BookingProps) {
  const [taken, setTaken] = useState<string[]>([]);
  const slots = availableSlots.filter((s) => s.status === "available" && !taken.includes(s.id));
  const dates = [...new Set(slots.map((s) => s.appointment_date))].sort();

  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const date = pickedDate && dates.includes(pickedDate) ? pickedDate : dates[0];
  const times = slots.filter((s) => s.appointment_date === date).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const slot = times.find((s) => s.id === slotId) ?? null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({ resolver: zodResolver(bookingSchema) });

  const onSubmit = async (values: BookingFormValues) => {
    if (!slot) return;
    setError(null);
    try {
      const res = await onRequestBooking({ ...values, slotId: slot.id });
      if (!res.success) {
        setError(res.message || "Something went wrong. Please try another time.");
        return;
      }
      setDone(`${format(parseISO(slot.appointment_date), "EEEE d MMM")} at ${formatTime(slot.start_time)}`);
      setTaken((t) => [...t, slot.id]);
      setSlotId(null);
      reset();
    } catch {
      setError("Could not send your request. Please check your connection and try again.");
    }
  };

  return (
    <section id="book" className="scroll-mt-4 bg-ink text-ivory">
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-x-20 gap-y-14 px-6 pb-20 pt-24 md:px-10 md:pb-24 md:pt-[120px]">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-7">
          <Eyebrow className="!text-clay-soft">Book</Eyebrow>
          <h2 className="text-6xl font-medium leading-[0.98] text-ivory md:text-[76px]">
            Ready when <em className="text-clay-soft">you</em> are.
          </h2>
          <p className="max-w-[420px] text-[#C9BFB1]">
            Choose a day and time. You&apos;ll get a confirmation once Asfan approves it.
            {whatsappHref && (
              <>
                {" "}Prefer to talk first?{" "}
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-ivory underline underline-offset-4 hover:text-clay-soft">
                  Message on WhatsApp
                </a>
                .
              </>
            )}
          </p>

          {dates.length === 0 ? (
            <p className="rounded-[14px] border border-[#3D3630] p-6 text-[#C9BFB1]">
              No open times right now. New times are added every week. Please check back soon or send a message.
            </p>
          ) : (
            <>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#A79C8E]">Day</legend>
                <div className="flex flex-wrap gap-2.5">
                  {dates.map((d) => {
                    const day = parseISO(d);
                    const on = d === date;
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={on}
                        onClick={() => { setPickedDate(d); setSlotId(null); }}
                        className={`flex min-h-[76px] w-[72px] flex-col items-center justify-center rounded-xl leading-tight transition-colors ${
                          on ? "bg-ivory text-ink" : "border border-[#3D3630] hover:border-ivory"
                        }`}
                      >
                        <span className="text-xs">{format(day, "EEE")}</span>
                        <span className="text-[22px] font-semibold">{format(day, "d")}</span>
                        <span className="text-[11px] opacity-70">{format(day, "MMM")}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-3 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#A79C8E]">Time</legend>
                <div className="flex flex-wrap gap-2.5">
                  {times.map((s) => {
                    const on = s.id === slotId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => { setSlotId(s.id); setDone(null); setError(null); }}
                        className={`min-h-11 rounded-full px-5 text-[15px] transition-colors ${
                          on ? "bg-ivory text-ink" : "border border-[#3D3630] hover:border-ivory"
                        }`}
                      >
                        {formatTime(s.start_time)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </>
          )}
        </div>

        <div className="min-w-0 flex-[1_1_380px] self-start rounded-[20px] bg-ivory p-8 text-ink md:p-10">
          {done ? (
            <div className="flex flex-col gap-4" role="status">
              <h3 className="text-[30px] font-semibold leading-tight">Request sent</h3>
              <p className="text-body">
                Your request for <strong className="font-semibold text-ink">{done}</strong>{" "}has been received. It&apos;s confirmed once Asfan approves it. You&apos;ll hear back on your phone.
              </p>
              <button type="button" onClick={() => setDone(null)} className="self-start font-semibold text-clay hover:underline">
                Book another time
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
              <h3 className="text-[30px] font-semibold leading-tight">
                {slot ? `${format(parseISO(slot.appointment_date), "EEEE d MMM")} · ${formatTime(slot.start_time)}` : "Pick a time first"}
              </h3>
              <Field label="Full name" error={errors.fullName?.message}>
                <input className={inputClass} autoComplete="name" {...register("fullName")} />
              </Field>
              <Field label="Phone number (WhatsApp)" error={errors.phoneNumber?.message}>
                <input className={inputClass} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile" {...register("phoneNumber")} />
              </Field>
              <Field label="Age (optional)" error={errors.age?.message}>
                <input className={inputClass} type="number" inputMode="numeric" {...register("age")} />
              </Field>
              <Field label="Anything I should know? (optional)" error={errors.sessionNote?.message}>
                <textarea className={`${inputClass} min-h-[84px]`} {...register("sessionNote")} />
              </Field>
              <p className="text-xs text-quiet">Please don&apos;t share medical records or ID. Only what&apos;s needed to book.</p>
              {error && <p className="rounded-[10px] bg-[#F3E1D7] px-3.5 py-3 text-sm font-medium text-[#8A3F24]" role="alert">{error}</p>}
              <button
                type="submit"
                disabled={!slot || isSubmitting}
                className="min-h-[52px] rounded-full bg-clay px-7 font-semibold text-white transition-colors hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Sending…" : "Request appointment"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-body">
      {label}
      {children}
      {error && <span className="font-medium text-[#8A3F24]">{error}</span>}
    </label>
  );
}
