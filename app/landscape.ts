import {useSyncExternalStore} from 'react';

/** A phone held sideways: wide and very short. Keep in sync with app/landscape.css. */
export const LANDSCAPE = '(max-height: 520px) and (orientation: landscape)';

const subscribe = (change: () => void) => {
  const query = matchMedia(LANDSCAPE);
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
};
export const useLandscape = () => useSyncExternalStore(subscribe, () => matchMedia(LANDSCAPE).matches, () => false);
