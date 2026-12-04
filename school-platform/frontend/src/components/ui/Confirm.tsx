import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./Modal";

type Resolver = (value: boolean) => void;
let openConfirm: ((message: string) => Promise<boolean>) | null = null;

export function confirmDialog(message: string): Promise<boolean> {
  if (openConfirm) return openConfirm(message);
  return Promise.resolve(window.confirm(message));
}

export function ConfirmHost() {
  const [state, setState] = useState<{ message: string; resolve: Resolver } | null>(null);

  useEffect(() => {
    openConfirm = (message) => new Promise<boolean>((resolve) => setState({ message, resolve }));
    return () => {
      openConfirm = null;
    };
  }, []);

  const close = (value: boolean) => {
    state?.resolve(value);
    setState(null);
  };

  return (
    <Modal
      open={state !== null}
      title="تأیید عملیات"
      onClose={() => close(false)}
      size="sm"
      footer={
        <>
          <button className="btn btn--ghost" type="button" onClick={() => close(false)}>
            انصراف
          </button>
          <button className="btn btn--danger" type="button" onClick={() => close(true)}>
            بله، انجام بده
          </button>
        </>
      }
    >
      <div className="confirm">
        <span className="confirm__icon">
          <AlertTriangle size={22} />
        </span>
        <p>{state?.message}</p>
      </div>
    </Modal>
  );
}
