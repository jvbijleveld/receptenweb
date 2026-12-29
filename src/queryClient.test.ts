import { onlineManager } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError } from './api/client';
import { createQueryClient } from './queryClient';

afterEach(() => {
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
});

it('weet bij het starten al dat er geen internet is', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  createQueryClient();
  expect(onlineManager.isOnline()).toBe(false);
});

it.each([
  { error: new ApiError('weg', 404), failureCount: 0, expected: false },
  { error: new ApiError('stuk', 500), failureCount: 0, expected: true },
  { error: new TypeError('Failed to fetch'), failureCount: 2, expected: true },
  { error: new TypeError('Failed to fetch'), failureCount: 3, expected: false },
])('probeert het na $error.message ($failureCount keer mislukt) opnieuw: $expected', (testCase) => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry;
  expect(retry).toBeTypeOf('function');
  expect((retry as (count: number, error: Error) => boolean)(testCase.failureCount, testCase.error)).toBe(
    testCase.expected,
  );
});
