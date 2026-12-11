import { describe, expect, it } from 'vitest';
import { getInteger } from './util';

describe('utils', () => {
  it('truncates decimal numbers', () => {
    expect(getInteger(10.99)).toBe(10);
    expect(getInteger(-3.5)).toBe(-3);
  });
});
