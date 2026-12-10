import { createContext, useContext, useRef, useState, type ReactNode } from "react";

const ConfirmContext = createContext<(message: string) => Promise<boolean>>(async () => false);
export const useConfirmation = () => useContext(ConfirmContext);

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const resolve = useRef<(confirmed: boolean) => void>(undefined);
  const [message, setMessage] = useState("");
  function confirm(text: string) {
    const element = dialog.current;
    if (!element || element.open) return Promise.resolve(false);
    setMessage(text);
    element.returnValue = "cancel";
    element.showModal();
    return new Promise<boolean>((done) => { resolve.current = done; });
  }
  return <ConfirmContext.Provider value={confirm}>
    {children}
    <dialog ref={dialog} className="vncs-confirm" aria-labelledby="vncs-confirm-title" aria-describedby="vncs-confirm-message"
      onClose={() => { resolve.current?.(dialog.current?.returnValue === "confirm"); resolve.current = undefined; }}>
      <h2 id="vncs-confirm-title">Confirmar ação</h2>
      <p id="vncs-confirm-message">{message}</p>
      <form method="dialog" className="studio-actions">
        <button value="cancel" autoFocus>Cancelar</button>
        <button value="confirm" className="studio-action-primary">Confirmar</button>
      </form>
    </dialog>
  </ConfirmContext.Provider>;
}
