"use client";

import { CircleHelp, X } from "lucide-react";
import { useRef } from "react";

export function SignInHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button className="help-trigger" onClick={() => dialog.current?.showModal()}>
      <CircleHelp aria-hidden="true" /> Sign-in help
    </button>
    <dialog ref={dialog} className="help-dialog" aria-labelledby="help-title">
      <header>
        <h2 id="help-title">Sign-in help</h2>
        <button className="icon-button" aria-label="Close help" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button>
      </header>
      <h3>Clinic tour</h3>
      <p>Choose a numbered stop on the sign-in page to follow a sample visit without signing in</p>
      <h3>Missing email</h3>
      <p>Check the address on your invitation and look in your spam folder. Request a new link after 15 minutes.</p>
      <h3>Verification codes</h3>
      <p>Connect an authenticator app the first time you sign in. If you lose access to the app, use a saved recovery code.</p>
      <button className="primary-button" onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  </>;
}
