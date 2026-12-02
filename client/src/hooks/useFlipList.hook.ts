import { useCallback, useLayoutEffect, useRef } from "react";

/** Matches --dur-slow and --ease-out in App.css. */
const DURATION_MS = 260;
const EASING = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

/**
 * Slides list items from their previous position to their new one when the list reorders.
 * Give each item `ref={register(key)}`; items keep their place by key across renders.
 */
const useFlipList = <T extends HTMLElement>() => {
  const nodes = useRef(new Map<string, T>());
  const tops = useRef(new Map<string, number>());
  const refs = useRef(new Map<string, (el: T | null) => void>());

  useLayoutEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    nodes.current.forEach((el, key) => {
      const top = el.offsetTop;
      const previous = tops.current.get(key);
      tops.current.set(key, top);
      if (previous === undefined || previous === top || reduceMotion || !el.animate) return;
      el.animate(
        [{ transform: `translateY(${previous - top}px)` }, { transform: 'none' }],
        { duration: DURATION_MS, easing: EASING },
      );
    });
  });

  // Stable per key, so React does not detach and reattach the ref on every render.
  return useCallback((key: string) => {
    let ref = refs.current.get(key);
    if (!ref) {
      ref = (el: T | null) => {
        if (el) {
          nodes.current.set(key, el);
        } else {
          nodes.current.delete(key);
          tops.current.delete(key);
          refs.current.delete(key);
        }
      };
      refs.current.set(key, ref);
    }
    return ref;
  }, []);
};

export default useFlipList;
