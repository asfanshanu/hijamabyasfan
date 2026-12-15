"use server";

import { createClient, createPublicClient } from "@/lib/supabase/server";
import { isUsingDemo, readDemoDB, writeDemoDB } from "./db";
import { revalidatePath } from "next/cache";
import { getErrorMessage } from "@/lib/error";

export async function requestAppointment(data: {
  fullName: string;
  phoneNumber: string;
  age?: number | string;
  slotId: string;
  sessionNote?: string;
}) {
  const ageVal = data.age ? parseInt(String(data.age), 10) : undefined;

  if (isUsingDemo()) {
    const db = readDemoDB();

    const slotIndex = db.availability_slots.findIndex((s) => s.id === data.slotId);
    if (slotIndex === -1) {
      return { success: false, message: "The selected time slot does not exist." };
    }

    const slot = db.availability_slots[slotIndex];
    if (slot.status !== "available") {
      return { success: false, message: "This slot is no longer available. Please choose another slot." };
    }

    const exists = db.appointments.some((a) => a.appointment_slot_id === data.slotId);
    if (exists) {
      return { success: false, message: "This time slot has already been requested." };
    }

    const newAppt = {
      id: "appt-" + Math.random().toString(36).substr(2, 9),
      full_name: data.fullName,
      phone_number: data.phoneNumber,
      age: ageVal,
      appointment_slot_id: data.slotId,
      session_note: data.sessionNote || "",
      status: "pending",
      admin_note: "",
      created_at: new Date().toISOString(),
    };

    db.availability_slots[slotIndex].status = "reserved";
    db.appointments.push(newAppt);
    
    writeDemoDB(db);
    revalidatePath("/admin/appointments");
    return { 
      success: true, 
      message: "Your appointment request has been received. Your appointment is confirmed only after approval." 
    };
  }

  try {
    // Visitors can't write tables directly; this database function checks the
    // input, locks the slot and creates the request in one step.
    const { error } = await createPublicClient().rpc("request_appointment", {
      p_slot_id: data.slotId,
      p_full_name: data.fullName,
      p_phone: data.phoneNumber,
      p_age: ageVal ?? null,
      p_note: data.sessionNote || null,
    });

    if (error) {
      const known: Record<string, string> = {
        SLOT_UNAVAILABLE: "Sorry, that time was just taken. Please pick another.",
        TOO_MANY_PENDING: "You already have requests waiting for approval. Asfan will get back to you soon.",
        INVALID_PHONE: "Please enter a valid 10-digit mobile number.",
        INVALID_NAME: "Please enter your name.",
        INVALID_AGE: "Age must be between 12 and 100.",
        NOTE_TOO_LONG: "Please keep the note under 300 characters.",
      };
      const code = Object.keys(known).find((k) => error.message.includes(k));
      if (!code) console.error("request_appointment failed:", { message: error.message });
      return { success: false, message: code ? known[code] : "Could not send your request. Please try again." };
    }

    revalidatePath("/admin");
    revalidatePath("/");
    return {
      success: true,
      message: "Your appointment request has been received. Your appointment is confirmed only after approval.",
    };
  } catch (err: unknown) {
    console.error("Error in requestAppointment Server Action:", { message: getErrorMessage(err) });
    return { success: false, message: "Could not send your request. Please try again." };
  }
}

export async function getPublicAvailableSlots() {
  if (isUsingDemo()) {
    const db = readDemoDB();
    return db.availability_slots.filter((s) => s.status === "available");
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("availability_slots")
      .select("*")
      .eq("status", "available")
      .gte("appointment_date", new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()))
      .order("appointment_date")
      .order("start_time");

    if (error) throw error;
    return data || [];
  } catch (err: unknown) {
    const message = getErrorMessage(err);
    console.error("Supabase failed querying public available slots:", {
      message,
    });
    throw new Error(message);
  }
}

export async function getAppointments() {
  if (isUsingDemo()) {
    const db = readDemoDB();
    // Join manually
    return db.appointments.map(appt => {
      const slot = db.availability_slots.find(s => s.id === appt.appointment_slot_id);
      return {
        ...appt,
        availability_slots: slot || null
      };
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("appointments")
      .select("*, availability_slots(*)")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err: unknown) {
    const message = getErrorMessage(err);
    console.error("Error retrieving appointments:", {
      message,
    });
    throw new Error(message);
  }
}

export async function updateAppointmentStatus(
  apptId: string, 
  status: "pending" | "confirmed" | "rescheduled" | "completed" | "cancelled" | "declined",
  adminNote?: string,
  newSlotId?: string
) {
  if (isUsingDemo()) {
    const db = readDemoDB();
    const apptIndex = db.appointments.findIndex(a => a.id === apptId);
    
    if (apptIndex === -1) {
      return { success: false, message: "Appointment not found." };
    }

    const appt = db.appointments[apptIndex];
    const oldSlotId = appt.appointment_slot_id;

    // Handle rescheduling logic
    if (status === "rescheduled" && newSlotId) {
      // 1. Release old slot
      if (oldSlotId) {
        const oldSlotIdx = db.availability_slots.findIndex(s => s.id === oldSlotId);
        if (oldSlotIdx !== -1) db.availability_slots[oldSlotIdx].status = "available";
      }

      // 2. Lock new slot
      const newSlotIdx = db.availability_slots.findIndex(s => s.id === newSlotId);
      if (newSlotIdx === -1) {
        return { success: false, message: "The newly selected slot does not exist." };
      }
      db.availability_slots[newSlotIdx].status = "booked";
      
      // 3. Update appointment
      appt.appointment_slot_id = newSlotId;
    } else if (status === "confirmed") {
      if (oldSlotId) {
        const slotIdx = db.availability_slots.findIndex(s => s.id === oldSlotId);
        if (slotIdx !== -1) db.availability_slots[slotIdx].status = "booked";
      }
    } else if (status === "declined" || status === "cancelled") {
      if (oldSlotId) {
        const slotIdx = db.availability_slots.findIndex(s => s.id === oldSlotId);
        if (slotIdx !== -1) db.availability_slots[slotIdx].status = "available";
      }
    }

    appt.status = status;
    if (adminNote !== undefined) {
      appt.admin_note = adminNote;
    }
    
    writeDemoDB(db);
    revalidatePath("/admin/appointments");
    return { success: true };
  }

  try {
    const supabase = await createClient();

    // Slot statuses follow automatically (database trigger sync_slot_status).
    const changes: { status: typeof status; admin_note?: string; appointment_slot_id?: string } = { status };
    if (adminNote !== undefined) changes.admin_note = adminNote;
    if (status === "rescheduled" && newSlotId) changes.appointment_slot_id = newSlotId;

    const { data: updated, error } = await supabase.from("appointments").update(changes).eq("id", apptId).select("id");
    if (error) {
      return {
        success: false,
        message: error.code === "23505" ? "That time already has another booking." : error.message,
      };
    }
    if (!updated?.length) return { success: false, message: "Appointment not found." };

    revalidatePath("/admin/appointments");
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    const message = getErrorMessage(err);
    console.error("Error in updateAppointmentStatus Server Action:", {
      message,
    });
    return { success: false, message };
  }
}

