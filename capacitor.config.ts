import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.pulse.ai",
  appName: "PULSE AI",
  webDir: "www",
  ios: { contentInset: "automatic" },
  server: { androidScheme: "https" }
};

export default config;
