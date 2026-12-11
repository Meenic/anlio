import { useLang } from "../../i18n/lang";
import { useAfter } from "../../useAfter";
import { Card } from "../../ui/Card";
import { SPINNER_DELAY_MS, Spinner } from "../../ui/Spinner";
import { StillConnecting } from "../../ui/StillConnecting";

type Props = { room: string; onCancel: () => void };

// Shown while a tab opened on a room's link connects: nothing, then a spinner after a second.
export function Connecting({ room, onCancel }: Props) {
  const late = useAfter(SPINNER_DELAY_MS);
  const { t } = useLang();
  return (
    <div className={late ? undefined : "hidden"}>
      <Card title={t.roomTitle(room)}>
        <div className="grid justify-items-center gap-4 text-muted">
          <Spinner size="size-10" />
          <StillConnecting onCancel={onCancel} />
        </div>
      </Card>
    </div>
  );
}
