import { useLang } from "../i18n/lang";
import { useAfter } from "../useAfter";

// How long a wait for the room runs before it can be cancelled.
const STILL_CONNECTING_MS = 10_000;

// After a long wait, says so and offers to stop.
export function StillConnecting({ onCancel }: { onCancel: () => void }) {
  const slow = useAfter(STILL_CONNECTING_MS);
  const { t } = useLang();
  if (!slow) return null;
  return (
    <p role="status" className="text-center font-medium text-muted">
      {t.stillConnecting}{" "}
      <button type="button" onClick={onCancel} className="cursor-pointer font-semibold underline">
        {t.cancel}
      </button>
    </p>
  );
}
