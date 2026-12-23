"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Network } from "@capacitor/network";
import { toast } from "sonner";

/**
 * Native Capacitor lifecycle bridge (status bar styling, Android hardware back button, network status).
 * Safely no-ops on desktop and mobile web browsers.
 */
export function CapacitorBridge() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    if (Capacitor.getPlatform() === "android") {
      void StatusBar.setBackgroundColor({ color: "#07070a" }).catch(() => {});
    }

    const backPromise = CapApp.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        void CapApp.exitApp();
      }
    });

    const netPromise = Network.addListener("networkStatusChange", (status) => {
      if (!status.connected) {
        toast.warning("Offline mode — cached schedule & queued attendance remain saved");
      } else {
        toast.success("Back online");
      }
    });

    return () => {
      void backPromise.then((h) => h.remove());
      void netPromise.then((h) => h.remove());
    };
  }, []);

  return null;
}
