'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { createSparkleCursor } from './core.js';
import type { SparkleController, SparkleOptions } from './types.js';

export interface SparkleCursorProps extends SparkleOptions {
  /** Updates options without remounting the effect when they change. */
  enabled?: boolean;
}

/**
 * Mounts the sparkle trail and returns the controller so you can call `burst()` whenever.
 *
 * ```tsx
 * const sparkles = useSparkleCursor({ density: 1.2 });
 * <button onClick={(e) => sparkles.current?.burst(e.clientX, e.clientY)}>plim</button>
 * ```
 */
export function useSparkleCursor(
  options: SparkleOptions & { enabled?: boolean } = {},
): RefObject<SparkleController | null> {
  const controller = useRef<SparkleController | null>(null);
  const { enabled = true, target, onSpawn, ...rest } = options;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const instance = createSparkleCursor({ ...rest, target, onSpawn });
    controller.current = instance;
    return () => {
      instance.destroy();
      controller.current = null;
    };
    // options are synced in the effect below; here we only mount/unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  useEffect(() => {
    controller.current?.update({ ...rest, target, onSpawn });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(rest)]);

  return controller;
}

/** `<SparkleCursor density={1.4} colors={['#95ff77']} />` e pronto. */
export function SparkleCursor(props: SparkleCursorProps): null {
  useSparkleCursor(props);
  return null;
}

export type { SparkleController, SparkleOptions } from './types.js';
