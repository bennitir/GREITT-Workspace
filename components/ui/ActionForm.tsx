"use client";

import { createContext, useContext, useId, useRef, useState, useTransition, type ButtonHTMLAttributes, type FormHTMLAttributes } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";

type Action = (data: FormData) => unknown | Promise<unknown>;
const text = {
  is: { pending: "Aðgerð í gangi…", success: "Aðgerð tókst.", error: "Ekki tókst að staðfesta aðgerðina. Innsláttur varðveittur; athugaðu stöðu áður en þú reynir aftur." },
  en: { pending: "Working…", success: "Action completed.", error: "Could not confirm the action. Your input is preserved; check the status before trying again." },
  pl: { pending: "Trwa wykonywanie…", success: "Operacja zakończona.", error: "Nie udało się potwierdzić operacji. Dane zachowano; sprawdź stan przed ponowną próbą." },
  sr: { pending: "Obrada je u toku…", success: "Radnja je završena.", error: "Radnja nije potvrđena. Unos je sačuvan; proverite stanje pre ponovnog pokušaja." },
};
function labels() {
  const language = typeof document === "undefined" ? "is" : document.documentElement.lang;
  return text[language as keyof typeof text] ?? text.is;
}

function errorMessage(error: unknown) {
  // Network failure is an unknown outcome, not proof that the server did not save.
  if (!(error instanceof Error) || "digest" in error || /fetch|network|load failed/i.test(error.message)) return labels().error;
  return error.message || labels().error;
}

export function ActionSpinner() {
  return <span aria-hidden="true" className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent align-middle motion-reduce:animate-none" />;
}

type FormState = { pending: boolean; activeId: string | null; choose: (id: string, action?: Action) => void };
const ActionContext = createContext<FormState | null>(null);

/** Keeps the existing action/validation boundary; only adds per-form feedback.
 * onSubmit avoids React's uncontrolled-form reset on a handled action error.
 * The original action remains available before hydration.
 */
export default function ActionForm({ action, children, onSubmit, onChange, pendingMessage, successMessage, ...props }: Omit<FormHTMLAttributes<HTMLFormElement>, "action"> & {
  action: Action;
  pendingMessage?: string;
  successMessage?: string;
}) {
  const router = useRouter();
  const lock = useRef(false);
  const selection = useRef<{ id: string; action?: Action } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [transitionPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  const pending = working || transitionPending;
  return <ActionContext.Provider value={{ pending, activeId, choose: (id, selectedAction) => { selection.current = { id, action: selectedAction }; } }}>
    <form {...props} action={action as (data: FormData) => void} aria-busy={pending} onChange={event => { setFeedback(null); onChange?.(event); }} onSubmit={event => {
      if (lock.current || pending) { event.preventDefault(); return; }
      onSubmit?.(event);
      if (event.defaultPrevented) { selection.current = null; return; }
      event.preventDefault();
      const form = event.currentTarget;
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      const data = new FormData(form, submitter);
      const selected = selection.current;
      selection.current = null;
      const perform = selected?.action ?? action;
      lock.current = true;
      setWorking(true);
      setActiveId(selected?.id ?? submitter?.id ?? null);
      setFeedback(null);
      startTransition(async () => {
        try {
          const result = await perform(data);
          // Some actions return an expected failure rather than throwing.
          if (result && typeof result === "object" && (("error" in result && result.error) || ("ok" in result && result.ok === false) || ("success" in result && result.success === false))) {
            const message = "error" in result && typeof result.error === "string" ? result.error : labels().error;
            setFeedback({ error: true, message });
            return;
          }
          setFeedback({ error: false, message: successMessage ?? labels().success });
          router.refresh();
        } catch (error) {
          // Redirect/notFound are framework control flow, never a failed save.
          unstable_rethrow(error);
          setFeedback({ error: true, message: errorMessage(error) });
        } finally {
          lock.current = false;
          setWorking(false);
        }
      });
    }}>
      {children}
      {pending ? <p role="status" className="mt-2 basis-full text-sm text-slate-600">{!activeId && <ActionSpinner />}{pendingMessage ?? labels().pending}</p> : feedback ? <p role={feedback.error ? "alert" : "status"} className={`mt-2 basis-full text-sm ${feedback.error ? "text-red-700" : "text-emerald-700"}`}>{feedback.message}</p> : null}
    </form>
  </ActionContext.Provider>;
}

export function ActionSubmitButton({ children, disabled, onClick, formAction, pendingLabel, id, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { pendingLabel?: string }) {
  const state = useContext(ActionContext);
  const generatedId = useId();
  const buttonId = id ?? generatedId;
  const submits = (props.type ?? "submit") === "submit";
  const active = submits && state?.pending && state.activeId === buttonId;
  return <button {...props} id={buttonId} type={props.type ?? "submit"} formAction={formAction} disabled={disabled || (submits && state?.pending)} aria-busy={active || undefined} onClick={event => {
    onClick?.(event);
    if (submits && !event.defaultPrevented) state?.choose(buttonId, typeof formAction === "function" ? formAction : undefined);
  }}>{active ? <><ActionSpinner />{pendingLabel ?? labels().pending}</> : children}</button>;
}

/** For standalone mutations; false means the user cancelled confirmation. */
export function ActionButton({ action, children, pendingLabel, successMessage, disabled, ...props }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type"> & {
  action: () => Promise<unknown>;
  pendingLabel?: string;
  successMessage?: string;
}) {
  const lock = useRef(false);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  return <span className="inline-flex flex-col items-start">
    <button {...props} type="button" disabled={disabled || pending} aria-busy={pending} onClick={() => {
      if (lock.current) return;
      lock.current = true;
      setFeedback(null);
      startTransition(async () => {
        try {
          const result = await action();
          if (result !== false) setFeedback({ error: false, message: typeof result === "string" ? result : successMessage ?? labels().success });
        } catch (error) {
          unstable_rethrow(error);
          setFeedback({ error: true, message: errorMessage(error) });
        } finally { lock.current = false; }
      });
    }}>{pending ? <><ActionSpinner />{pendingLabel ?? labels().pending}</> : children}</button>
    {feedback && <span role={feedback.error ? "alert" : "status"} className={`mt-1 text-sm ${feedback.error ? "text-red-700" : "text-emerald-700"}`}>{feedback.message}</span>}
  </span>;
}
