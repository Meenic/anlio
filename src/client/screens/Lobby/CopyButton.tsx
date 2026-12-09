import { useEffect, useState } from "react";
import { Button } from "../../ui/Button";

type Props = { link: string };

const COPIED_MS = 2_000;

// Copies the room link, then says "Copied!" for a moment.
export function CopyButton({ link }: Props) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), COPIED_MS);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="mt-3 grid">
      <Button variant="secondary" onClick={copy}>
        <span aria-live="polite">{status === "copied" ? "Copied!" : "Copy link"}</span>
      </Button>
      {status === "failed" && (
        <p className="mt-2 text-sm text-muted">Couldn't copy. Select the link above instead.</p>
      )}
    </div>
  );
}
