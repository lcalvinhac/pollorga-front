"use client";

import { useEffect, useRef, useState } from "react";
import { useConvex } from "convex/react";
import { WifiOffIcon } from "lucide-react";

const POLL_INTERVAL_MS = 2000;
const LOST_AFTER_MS = 3000;

/**
 * Signale une perte de connexion à Convex : sans elle, les pages restent sur
 * leurs squelettes sans explication. N'apparaît qu'après une première
 * connexion réussie et 3 s de coupure, pour ignorer les micro-coupures.
 */
const ConnectionBanner = () => {
  const client = useConvex();
  const [lost, setLost] = useState(false);
  const disconnectedSince = useRef<number | null>(null);

  useEffect(() => {
    const check = () => {
      const { hasEverConnected, isWebSocketConnected } = client.connectionState();
      if (!hasEverConnected || isWebSocketConnected) {
        disconnectedSince.current = null;
        setLost(false);
        return;
      }
      const now = Date.now();
      disconnectedSince.current ??= now;
      setLost(now - disconnectedSince.current >= LOST_AFTER_MS);
    };

    check();
    const id = setInterval(check, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [client]);

  // La région `role="status"` reste montée pour que le message soit annoncé
  // par les lecteurs d'écran quand il apparaît.
  return (
    <div role="status" className="shrink-0">
      {lost && (
        <div className="flex items-center gap-3 bg-gold-soft px-4 py-2 text-sm text-gold-foreground">
          <WifiOffIcon className="size-4 shrink-0" aria-hidden="true" />
          <p>Connexion perdue. Reconnexion en cours…</p>
        </div>
      )}
    </div>
  );
};

export default ConnectionBanner;
