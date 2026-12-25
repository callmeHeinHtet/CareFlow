"use client";

import { CircleHelp, X } from "lucide-react";
import { useRef } from "react";

export function SignInHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button className="help-trigger" onClick={() => dialog.current?.showModal()}>
      <CircleHelp size={18} /> Sign-in help
    </button>
    <dialog ref={dialog} className="help-dialog" aria-labelledby="help-title">
      <div className="modal-head">
        <h2 id="help-title">Sign-in help</h2>
        <button className="icon-button" aria-label="Close help" onClick={() => dialog.current?.close()}><X size={18} /></button>
      </div>
      <h3>Visiting CareFlow?</h3>
      <p>Choose a numbered stop on the clinic map to follow a sample visit. You can explore all six stops without signing in.</p>
      <h3>Waiting for a link?</h3>
      <p>Use the address on your staff invitation. Check your spam folder, then request a new link if 15 minutes have passed.</p>
      <h3>Need a verification code?</h3>
      <p>On your first visit, follow the setup steps to connect an authenticator. If you lose access later, use one of your saved recovery codes.</p>
      <button className="primary-button" onClick={() => dialog.current?.close()}>Got it</button>
    </dialog>
  </>;
}
