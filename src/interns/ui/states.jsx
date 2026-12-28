"use client";
import { Inbox } from "lucide-react";
import { Button, Panel } from "@/design-system";
import { signOut } from "./signOut";
import { errorText } from "./errors";

export const Loading = () => (
  <div aria-busy="true" role="status" className="space-y-3 py-4">
    <span className="sr-only">Loading</span>
    <div className="stat-grid">{[0, 1, 2, 3].map((n) => <div key={n} className="h-24 animate-pulse rounded-[14px] bg-(--im-border,#ddd)/50" />)}</div>
    <div className="h-40 animate-pulse rounded-[14px] bg-(--im-border,#ddd)/50" />
  </div>
);
const Message = ({ title, text, children, role }) => (
  <Panel>
    <div role={role} className="py-6 text-center">
      <h2 className="m-0 text-base font-semibold">{title}</h2>
      {text && <p className="mt-2 text-sm opacity-70">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  </Panel>
);
export const ErrorState = ({ onRetry, error }) => (error?.message === "ROLE_MISMATCH" ? (
  <Message role="alert" title="Please sign in again" text="Your account has changed."><Button onClick={signOut}>Sign out</Button></Message>
) : (
  <Message role="alert" title="This page did not load" text={error?.response ? errorText(error) : "Check your connection and try again."}><Button onClick={onRetry}>Try again</Button></Message>
));
// Shown when the permission list did not load, so missing buttons are explained.
export const CanNote = ({ can }) => (can.status === "error" ? (
  <p role="alert" className="text-sm">Your permissions did not load. Some buttons are hidden. <Button variant="secondary" size="sm" onClick={can.retry}>Try again</Button></p>
) : null);
export const Empty = ({ title = "Nothing here yet", text, children }) => (
  <Message title={title} text={text}>
    <Inbox size={28} aria-hidden className="mx-auto opacity-50" />
    {children && <div className="mt-3">{children}</div>}
  </Message>
);
export const NoAccess = () => <Message role="alert" title="You do not have access to this page" />;
export const Deactivated = () => (
  <Message role="alert" title="This account is deactivated."><Button onClick={signOut}>Sign out</Button></Message>
);
