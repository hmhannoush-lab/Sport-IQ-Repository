import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Shows a small banner while the device has no connection. Logs, plans and
 * the saved clips keep working; only the AI coach and translation need internet.
 */
export function OfflineNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-2 bg-amber-100 text-amber-900 text-sm px-4 py-2 border-b border-amber-300"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        You're offline. Your logs and plans still work. The AI coach needs internet.
      </span>
    </div>
  );
}
