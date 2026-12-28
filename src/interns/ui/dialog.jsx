"use client";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { Button } from "@/design-system";
import { Form } from "./form";

// The one dialog for F2-F5. Mount it only while open. It closes itself after a good save.
export function FormDialog({ title, children, onSubmit, onClose, submitLabel, variant, validate, onError }) {
  return (
    <ResponsiveModal open onClose={onClose} title={title} closeOnBackdrop={false}>
      <Form submitLabel={submitLabel} variant={variant} validate={validate} onError={onError}
        onSubmit={async () => { await onSubmit(); onClose(); }}
        secondary={(busy) => <Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>}>
        {children}
      </Form>
    </ResponsiveModal>
  );
}
