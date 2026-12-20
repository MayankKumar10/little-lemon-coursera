import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  submitAPI,
  validateBookingForm,
  type BookingFormData,
  type Reservation
} from './Little_lemon_restaurant_capstoneOne';

const today = '2026-12-21';
const validForm: BookingFormData = {
  date: '2026-12-22',
  time: '19:00',
  guests: 2,
  occasion: 'Casual',
  seating: 'Indoor Dining',
  fullName: 'Alex Rivera',
  email: 'alex@example.com',
  specialRequests: ''
};

const reservationsKey = 'little_lemon_reservations_v1';
const storedValues = new Map<string, string>();
const localStorageMock = {
  getItem: vi.fn((key: string) => storedValues.get(key) ?? null),
  setItem: vi.fn((key: string, value: string) => {
    storedValues.set(key, value);
  })
};

beforeEach(() => {
  storedValues.clear();
  localStorageMock.getItem.mockClear();
  localStorageMock.setItem.mockClear();
  localStorageMock.setItem.mockImplementation((key, value) => {
    storedValues.set(key, value);
  });
  vi.stubGlobal('window', { localStorage: localStorageMock });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('validateBookingForm', () => {
  it('accepts a valid booking at the guest and request limits', () => {
    const errors = validateBookingForm(
      { ...validForm, guests: 10, specialRequests: 'x'.repeat(200) },
      ['19:00'],
      today
    );

    expect(errors).toEqual({});
  });

  it('rejects past dates and unavailable time slots', () => {
    const errors = validateBookingForm(
      { ...validForm, date: '2026-12-20', time: '20:00' },
      [],
      today
    );

    expect(errors.date).toMatch(/Past dates cannot be booked/);
    expect(errors.time).toMatch(/fully booked/);
  });

  it('reports invalid guest count, name, email, and overlong requests', () => {
    const errors = validateBookingForm(
      {
        ...validForm,
        guests: 11,
        fullName: ' ',
        email: 'invalid-email',
        specialRequests: 'x'.repeat(201)
      },
      ['19:00'],
      today
    );

    expect(errors).toMatchObject({
      guests: expect.stringMatching(/limited to 10 guests/),
      fullName: 'Full name is required.',
      email: expect.stringMatching(/valid email address/),
      specialRequests: 'Special requests must be 200 characters or fewer.'
    });
  });
});

describe('submitAPI', () => {
  it('stores a new reservation and returns its confirmation details', () => {
    const result = submitAPI(validForm);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.reservation.id).toMatch(/^LL-[A-Z2-9]{6}$/);
    expect(result.reservation.createdAt).toBeTruthy();
    expect(JSON.parse(storedValues.get(reservationsKey) ?? '[]')).toEqual([result.reservation]);
  });

  it('rejects a time slot that is already reserved', () => {
    const existingReservation: Reservation = {
      ...validForm,
      id: 'LL-ABC234',
      createdAt: '2026-12-20T12:00:00.000Z'
    };
    storedValues.set(reservationsKey, JSON.stringify([existingReservation]));

    const result = submitAPI(validForm);

    expect(result).toEqual({
      success: false,
      error: 'This time slot was just booked. Please select another time.'
    });
    expect(localStorageMock.setItem).not.toHaveBeenCalled();
  });

  it('returns an error when browser storage cannot save a reservation', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorageMock.setItem.mockImplementation(() => {
      throw new Error('Storage quota exceeded');
    });

    const result = submitAPI(validForm);

    expect(result).toEqual({
      success: false,
      error: 'Unable to save your reservation. Please try again.'
    });
  });
});
