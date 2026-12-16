// Tests run without the PWA plugin's virtual module (see vite.config.ts
// test.alias): no service worker, so never a new version waiting.
export function useRegisterSW() {
  return {
    needRefresh: [false, () => {}] as [boolean, (value: boolean) => void],
    offlineReady: [false, () => {}] as [boolean, (value: boolean) => void],
    updateServiceWorker: async () => {},
  };
}
