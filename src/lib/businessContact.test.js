import { describe, expect, test } from 'bun:test';
import { BUSINESS_PHONE_NUMBER, BUSINESS_CALL_HREF, BUSINESS_TEXT_HREF } from './businessContact';

describe('business call and text contact', () => {
  test('calls use the existing 7789894357 texting number, without an extension', () => {
    expect(BUSINESS_CALL_HREF).toBe('tel:+17789894357');
  });

  test('texts and calls use the same business number', () => {
    expect(BUSINESS_PHONE_NUMBER).toBe('17789894357');
    expect(BUSINESS_TEXT_HREF).toBe('sms:+17789894357');
    expect(BUSINESS_TEXT_HREF.slice(4)).toBe(BUSINESS_CALL_HREF.slice(4));
  });
});