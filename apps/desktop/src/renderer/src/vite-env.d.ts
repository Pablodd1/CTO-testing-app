/// <reference types="vite/client" />

import type { VitalsApi } from '../../preload';

declare global {
  interface Window {
    vitals: VitalsApi;
  }
}

export {};
