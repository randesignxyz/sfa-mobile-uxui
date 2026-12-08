/** Try precise GPS first, then the browser's network location, with a hard deadline. */
export function getCurrentLocation(
  geolocation: Geolocation,
  timeoutMs = 20000,
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    let finished = false;
    const finish = (position?: GeolocationPosition, error?: unknown) => {
      if (finished) return;
      finished = true;
      clearTimeout(deadline);
      if (position) resolve(position);
      else reject(error);
    };
    const deadline = setTimeout(
      () =>
        finish(undefined, { code: 3, message: 'Location request timed out.' }),
      timeoutMs,
    );
    try {
      geolocation.getCurrentPosition(
        (position) => finish(position),
        (error) => {
          if (finished) return;
          if (error.code === 1) {
            finish(undefined, error);
            return;
          }
          try {
            geolocation.getCurrentPosition(
              (position) => finish(position),
              (fallbackError) => finish(undefined, fallbackError),
              { enableHighAccuracy: false, timeout: 9000, maximumAge: 0 },
            );
          } catch (fallbackError) {
            finish(undefined, fallbackError);
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
      );
    } catch (error) {
      finish(undefined, error);
    }
  });
}
