/**
 * Three.js' GLTFLoader reports network progress with ProgressEvent.
 * Node's server-rendering runtime may not expose that browser constructor.
 * Keep the shim server-safe; browsers retain their native implementation.
 */
if (typeof globalThis.ProgressEvent === "undefined" && typeof globalThis.Event !== "undefined") {
  class ProgressEventShim extends Event {
    readonly lengthComputable: boolean;
    readonly loaded: number;
    readonly total: number;

    constructor(type: string, init: { lengthComputable?: boolean; loaded?: number; total?: number } = {}) {
      super(type);
      this.lengthComputable = init.lengthComputable ?? false;
      this.loaded = init.loaded ?? 0;
      this.total = init.total ?? 0;
    }
  }

  Object.defineProperty(globalThis, "ProgressEvent", {
    configurable: true,
    writable: true,
    value: ProgressEventShim,
  });
}
