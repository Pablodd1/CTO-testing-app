export {};

declare global {
  interface Window {
    vitals: {
      getAppInfo: () => Promise<{ version: string; platform: string }>;
    };
  }
}
