import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();
const isHttpDev = Boolean(serverUrl && serverUrl.startsWith("http://"));

const allowNavigation: string[] = [
  "*.supabase.co",
  "challenges.cloudflare.com",
  "checkout.razorpay.com",
  "js.stripe.com",
];

if (serverUrl) {
  try {
    allowNavigation.push(new URL(serverUrl).hostname);
  } catch {
    // Ignore malformed URL during static config parse
  }
}

const config: CapacitorConfig = {
  appId: "edu.svps.schoolos",
  appName: "SchoolOS",
  webDir: "mobile-shell",
  backgroundColor: "#07070a",
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: isHttpDev,
          allowNavigation,
          errorPath: "/~offline",
        },
      }
    : {}),
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: isHttpDev,
  },
  ios: {
    contentInset: "automatic",
    scrollEnabled: true,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1200,
      backgroundColor: "#07070a",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#07070a",
    },
  },
};

export default config;
