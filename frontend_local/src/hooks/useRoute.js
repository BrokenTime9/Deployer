import { useSyncExternalStore } from 'react';
import { matchRoute } from '../utils/routes';

const subscribe = (callback) => {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
};
const getPath = () => window.location.hash.replace(/^#/, '') || '/';

export default function useRoute() {
  return matchRoute(useSyncExternalStore(subscribe, getPath, () => '/'));
}
