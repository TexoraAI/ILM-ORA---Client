"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useToast } from "../Toast";
import EventForm from "./EventForm";
import ScheduleForm from "./ScheduleForm";
import EmailComposer from "./EmailComposer";
import ContactForm from "./ContactForm";
import MeetingSetup from "./MeetingSetup";
import JoinMeetingModal from "./JoinMeetingModal";
import { createSchedule } from "../../../../../services/scheduleService";
import * as scheduleApi from "../../../../../services/scheduleService";
import { callApi } from "./apiCompat";
// import { createEvent, updateEvent } from "../../../../../services/eventService";
// import auth from "../../../../../auth";
import { createEvent, updateEvent } from "../../../../../services/eventService";
import { draftEmail, sendEmail } from "../../../../../services/emailService";
import {
  createContact,
  updateContact,
  deleteContact,
} from "../../../../../services/contactService";
import auth from "../../../../../auth";
const REMINDER_MAP = {
  "No reminder": "NO_REMINDER",
  "5 minutes before": "5MIN",
  "10 minutes before": "10MIN",
  "30 minutes before": "30MIN",
  "1 hour before": "1HOUR",
  "1 day before": "1DAY",
};

const REPEAT_MAP = {
  "Does not repeat": "DOES_NOT_REPEAT",
  Daily: "DAILY",
  Weekly: "WEEKLY",
  Monthly: "MONTHLY",
  "Custom...": "CUSTOM",
};

const AVAILABILITY_MAP = {
  Busy: "BUSY",
  Free: "FREE",
  Tentative: "TENTATIVE",
  "Out of office": "OUT_OF_OFFICE",
};

// Server messages that expose internals (SQL, stack traces ...) are never shown
// to the user; they get the friendly fallback instead. The full error is still
// logged to the console for developers.
const TECHNICAL_RE =
  /(could not execute|\bsql\b|exception|error:|insert into|update .* set|constraint|transaction|hibernate|jdbc|stack ?trace|\borg\.|\bjava\.|null ?pointer|\bat [\w.$]+\()/i;
function friendlyError(err, fallback) {
  const d = err?.response?.data;
  const raw = typeof d === "string" ? d : d?.error || d?.message || "";
  if (!raw || typeof raw !== "string" || raw.length > 160 || TECHNICAL_RE.test(raw))
    return fallback;
  return raw;
}

const WorkspaceModalContext = createContext(null);

export function useWorkspaceModal() {
  const ctx = useContext(WorkspaceModalContext);
  if (!ctx) {
    throw new Error(
      "useWorkspaceModal must be used within a WorkspaceModalProvider",
    );
  }
  return ctx;
}

export function WorkspaceModalProvider({ children }) {
  const [modal, setModal] = useState(null); // { type, props }
  const showToast = useToast();

  const close = useCallback(() => setModal(null), []);

  const openEventForm = useCallback(
    (eventToEdit, onCreated) =>
      setModal({ type: "event", props: { eventToEdit, onCreated } }),
    [],
  );
  // openScheduleForm(null, onCreated) is how MySchedules calls it, so accept a
  // refresh callback as the 2nd argument (it used to be dropped silently).
  const openScheduleForm = useCallback(
    (first, second) =>
      setModal({
        type: "schedule",
        props: {
          ...(first && typeof first === "object" && !first.nativeEvent ? first : {}),
          ...(typeof second === "function" ? { onCreated: second } : {}),
        },
      }),
    [],
  );
  // const openEmailComposer = useCallback(
  //   (props) => setModal({ type: "email", props: props || {} }),
  //   [],
  // );
  // openEmailComposer(onSent, { to: ["a@b.com"] }) -> opens with recipients prefilled
  const openEmailComposer = useCallback(
    (onSent, initial) =>
      setModal({
        type: "email",
        props: { onSent: typeof onSent === "function" ? onSent : undefined, initialTo: initial?.to },
      }),
    [],
  );
  const openContactForm = useCallback(
    (contactToEdit, onCreated) =>
      setModal({ type: "contact", props: { contactToEdit, onCreated } }),
    [],
  );
  const openMeetingSetup = useCallback(
    (props) => setModal({ type: "meeting", props: props || {} }),
    [],
  );
  const openJoinMeeting = useCallback(
    (props) => setModal({ type: "join", props: props || {} }),
    [],
  );

  const value = useMemo(
    () => ({
      openEventForm,
      openScheduleForm,
      openEmailComposer,
      openContactForm,
      openMeetingSetup,
      openJoinMeeting,
      closeModal: close,
    }),
    [
      openEventForm,
      openScheduleForm,
      openEmailComposer,
      openContactForm,
      openMeetingSetup,
      openJoinMeeting,
      close,
    ],
  );

  let node = null;

  if (modal?.type === "event") {
    node = (
      <EventForm
        eventToEdit={modal.props.eventToEdit}
        onClose={close}
        onSubmit={(data) => {
          const currentUser = auth.getCurrentUser();

          const payload = {
            title: data.title,
            date: data.date,
            startTime: data.startTime,
            endTime: data.endTime,
            location: data.location,
            mode: data.mode === "Online" ? "ONLINE" : "IN_PERSON",
            description: data.description,
            purpose: data.purpose,
            reminder: REMINDER_MAP[data.reminder] || "NO_REMINDER",
            repeat: REPEAT_MAP[data.repeat] || "DOES_NOT_REPEAT",
            availability: AVAILABILITY_MAP[data.availability] || "BUSY",
            requiredAttendees: data.required,
            optionalAttendees: data.optional,
            creatorName: currentUser.name || currentUser.email || "Unknown",
            organizationId: currentUser.organizationId || null,
          };
          createEvent(payload)
            .then((res) => {
              close();
              showToast(`Event "${data.title}" created successfully`);
              modal.props.onCreated?.(res.data);
            })
            .catch((err) => {
              console.error("Failed to create event:", err);
              showToast(
                friendlyError(err, "Could not create event. Please try again."),
                "error",
              );
            });
        }}
      />
    );
  } else if (modal?.type === "schedule") {
    node = (
      <ScheduleForm
        scheduleToEdit={modal.props.scheduleToEdit}
        onClose={close}
        onSubmit={(data) => {
          const editing = modal.props.scheduleToEdit;
          const request = editing
            ? callApi(scheduleApi, "updateSchedule", editing.id, data)
            : createSchedule(data);
          return request
            .then((res) => {
              close();
              const created = res?.data;
              showToast(
                editing
                  ? `Schedule "${data.title}" updated successfully`
                  : created?.meetingUrl
                    ? `Schedule "${data.title}" created — meeting link ready`
                    : `Schedule "${data.title}" created successfully`,
              );
              modal.props.onCreated?.(created);
            })
            .catch((err) => {
              console.error("Failed to create schedule:", err);
              showToast(
                err?.unavailable
                  ? "Updating a schedule isn't available yet."
                  : friendlyError(err, "Could not save the schedule. Please try again."),
                "error",
              );
            });
        }}
      />
    );
  } else if (modal?.type === "email") {
    node = (
      <EmailComposer
        initialTo={modal.props.initialTo}
        onClose={close}
        onSubmit={(data) => {
          const form = new FormData();
          if (data.from) form.append("fromEmail", data.from);
          form.append("subject", data.subject || "");
          form.append("body", data.message || "");
          (data.to || []).forEach((email) => form.append("toEmails", email));
          (data.cc || []).forEach((email) => form.append("ccEmails", email));
          (data.bcc || []).forEach((email) => form.append("bccEmails", email));
          (data.attachments || []).forEach((file) =>
            form.append("files", file),
          );

          const request =
            data.action === "draft" ? draftEmail(form) : sendEmail(form);

          // resolves true/false so the composer can show a busy state and re-enable on failure
          return request
            .then((res) => {
              close();
              if (data.action === "draft") {
                showToast("Draft saved successfully");
              } else if (data.scheduleSend) {
                showToast("Email scheduled successfully");
              } else {
                showToast("Email sent successfully");
              }
              modal.props.onSent?.(res.data);
              return true;
            })
            .catch((err) => {
              console.error("Failed to save/send email:", err);
              showToast(
                friendlyError(err, "Could not save or send this email. Please try again."),
                "error",
              );
              return false;
            });
        }}
      />
    );
  } else if (modal?.type === "contact") {
    node = (
      <ContactForm
        contactToEdit={modal.props.contactToEdit}
        onClose={close}
        onSubmit={(data) => {
          const nameParts = data.name.trim().split(/\s+/);
          // empty optional fields are sent as null (an empty string can fail
          // server-side phone/size validation and turn a valid contact into an error)
          const payload = {
            firstName: nameParts[0],
            lastName: nameParts.slice(1).join(" ") || "",
            email: data.email,
            phone: data.phone || null,
            role: data.role,
            organization: data.organization || null,
            notes: data.notes || null,
          };

          const isEdit = Boolean(modal.props.contactToEdit);
          const request = isEdit
            ? updateContact(modal.props.contactToEdit.id, payload)
            : createContact(payload);

          request
            .then((res) => {
              close();
              showToast(
                isEdit
                  ? `Contact "${data.name}" updated successfully`
                  : `Contact "${data.name}" added successfully`,
              );
              modal.props.onCreated?.(res.data);
            })
            .catch((err) => {
              console.error(
                isEdit
                  ? "Failed to update contact:"
                  : "Failed to create contact:",
                err,
              );
              showToast(
                friendlyError(
                  err,
                  isEdit
                    ? "Could not update contact. Please try again."
                    : "Could not add contact. Please try again.",
                ),
                "error",
              );
            });
        }}
      />
    );
  } else if (modal?.type === "meeting") {
    node = (
      <MeetingSetup
        onClose={close}
        onSubmit={(data) => {
          close();
          showToast(`Meeting "${data.title}" started successfully`);
          modal.props.onStarted?.(data);
        }}
      />
    );
  } else if (modal?.type === "join") {
    node = (
      <JoinMeetingModal
        initialValue={modal.props.initialValue || ""}
        onClose={close}
        onSubmit={(data) => {
          close();
          showToast(`Joined meeting "${data.meetingRef}" successfully`);
          modal.props.onJoined?.(data);
        }}
      />
    );
  }

  return (
    <WorkspaceModalContext.Provider value={value}>
      {children}
      {node}
    </WorkspaceModalContext.Provider>
  );
}
