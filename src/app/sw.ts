import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkOnly, Serwist, StaleWhileRevalidate } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

interface SwPushEvent extends Event {
  data?: {
    json(): { title?: string; body?: string; url?: string };
    text(): string;
  } | null;
  waitUntil(promise: Promise<unknown>): void;
}

interface SwNotificationClickEvent extends Event {
  notification: {
    data?: { url?: string };
    close(): void;
  };
  waitUntil(promise: Promise<unknown>): void;
}

interface SwGlobal {
  __SW_MANIFEST?: (PrecacheEntry | string)[];
  registration: {
    showNotification(title: string, options?: Record<string, unknown>): Promise<void>;
  };
  clients: {
    matchAll(options?: { type?: string; includeUncontrolled?: boolean }): Promise<Array<{ url: string; focus?: () => Promise<unknown> }>>;
    openWindow(url: string): Promise<unknown>;
  };
  addEventListener(type: "push", listener: (event: SwPushEvent) => void): void;
  addEventListener(type: "notificationclick", listener: (event: SwNotificationClickEvent) => void): void;
}

declare const self: SwGlobal;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // Zero-data-leak cache policy: never cache API responses or role-authenticated HTML/RSC payloads in shared HTTP cache.
  runtimeCaching: [
    {
      matcher: ({ url }) =>
        url.pathname.startsWith("/api/") ||
        url.pathname.startsWith("/admin") ||
        url.pathname.startsWith("/teacher") ||
        url.pathname.startsWith("/student") ||
        url.pathname.startsWith("/parent"),
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ url }) => url.pathname.startsWith("/_next/static/"),
      handler: new CacheFirst({
        cacheName: "schoolos-next-static",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 96,
            maxAgeSeconds: 30 * 24 * 60 * 60,
          }),
        ],
      }),
    },
    {
      matcher: ({ url }) =>
        /\.(?:png|jpg|jpeg|svg|webp|ico|woff2)$/i.test(url.pathname) && !url.pathname.startsWith("/api/"),
      handler: new StaleWhileRevalidate({
        cacheName: "schoolos-public-assets",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 64,
            maxAgeSeconds: 14 * 24 * 60 * 60,
          }),
        ],
      }),
    },
  ],
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();

// Web Push notification handler (VAPID)
self.addEventListener("push", (event) => {
  let payload: { title?: string; body?: string; url?: string } = {
    title: "SchoolOS Update",
    body: "You have a new school notification.",
    url: "/login",
  };

  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "SchoolOS Update", {
      body: payload.body || "Tap to open SchoolOS",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: payload.url || "/login" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/login";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && client.focus) {
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
