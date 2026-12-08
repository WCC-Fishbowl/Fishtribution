import { create } from "zustand";
import type { Point } from "geojson";

type LocationStore = {
  location: Point | null;
  error: string | null;
  watchId: number | null;
  getLocation: () => Promise<Point | null>;
  startWatching: () => void;
  stopWatching: () => void;
};

export const useLocationStore = create<LocationStore>((set, get) => ({
  location: null,
  error: null,
  watchId: null,

  getLocation: () =>
    new Promise<Point | null>((resolve) => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) {
        const msg = "Geolocation is not supported by this browser.";
        set({ location: null, error: msg });
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (result) => {
          const { longitude, latitude } = result.coords;
          const current = get().location;

          // Keep the existing Point reference if coordinates didn't change
          if (
            current &&
            current.coordinates[0] === longitude &&
            current.coordinates[1] === latitude
          ) {
            set({ error: null });
            resolve(current);
            return;
          }

          const location: Point = {
            type: "Point",
            coordinates: [longitude, latitude],
          };

          set({ location, error: null });
          resolve(location);
        },
        (error) => {
          const msg = `Location error ${error.code}: ${error.message}`;
          set({ location: null, error: msg });
          resolve(null); // Resolves null cleanly instead of crashing Next.js
        }
      );
    }),

  startWatching: () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) return;
    if (get().watchId !== null) return;

    const watchId = navigator.geolocation.watchPosition(
      (result) => {
        const { longitude, latitude } = result.coords;
        const current = get().location;

        // Prevent unnecessary re-renders if coordinates haven't changed
        if (
          current &&
          current.coordinates[0] === longitude &&
          current.coordinates[1] === latitude
        ) {
          return;
        }

        set({
          error: null,
          location: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
        });
      },
      (error) => {
        set({ error: `Location error ${error.code}: ${error.message}` });
      }
    );

    set({ watchId });
  },

  stopWatching: () => {
    const { watchId } = get();

    if (watchId !== null && typeof window !== "undefined") {
      navigator.geolocation.clearWatch(watchId);
      set({ watchId: null });
    }
  },
}));
