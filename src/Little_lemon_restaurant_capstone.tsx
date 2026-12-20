import './App.css';
import React, { useState, useReducer, useEffect, useMemo, useRef } from 'react';
import {
  Menu,
  X,
  Calendar,
  Clock,
  Users,
  Sparkles,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  Star,
  Utensils,
  Bike,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Info,
  ChefHat,
  Camera as Instagram,
  Users as Facebook,
  MessageCircle as Twitter
} from 'lucide-react';

/* ============================================================================
 * 1. DETERMINISTIC SEEDED API & LOCALSTORAGE PERSISTENCE
 *    Mirrors the Meta Front-End Capstone API (`fetchAPI` & `submitAPI`)
 *    enhanced with localStorage persistence to prevent double-booking.
 * ============================================================================ */

const STORAGE_KEY = 'little_lemon_reservations_v1';

/**
 * Deterministic pseudo-random number generator based on a numeric seed.
 * Ensures the same date always yields the same base available time slots.
 */
const seededRandom = (seed: number) => {
  const m = 2 ** 35 - 31;
  const a = 185852;
  let s = seed % m;
  return () => {
    s = (s * a) % m;
    return s / m;
  };
};

/**
 * Returns today's date formatted as YYYY-MM-DD in local time.
 */
export const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Formats YYYY-MM-DD into a readable string (e.g., "Sunday, Dec 20, 2026").
 */
const formatReadableDate = (dateStr: string) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

/**
 * Reads saved reservations from localStorage safely.
 */
export const getStoredReservations = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to read reservations from localStorage:', err);
    return [];
  }
};

/**
 * Writes reservations array to localStorage safely.
 */
const saveStoredReservations = (reservations: unknown[]) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
  } catch (err) {
    console.error('Failed to save reservations to localStorage:', err);
  }
};

/**
 * Fetches available time slots for a given Date object or YYYY-MM-DD string.
 * Subtracts any time slots already booked for that date in localStorage.
 */
export const fetchAPI = (dateInput: Date | string) => {
  const dateStr =
    typeof dateInput === 'string'
      ? dateInput
      : `${dateInput.getFullYear()}-${String(dateInput.getMonth() + 1).padStart(2, '0')}-${String(
          dateInput.getDate()
        ).padStart(2, '0')}`;

  const [year, month, day] = dateStr.split('-').map(Number);
  const seed = year * 10000 + month * 100 + day;
  const random = seededRandom(seed);

  const baseSlots = [];
  for (let hour = 17; hour <= 22; hour++) {
    if (random() < 0.55) {
      baseSlots.push(`${hour}:00`);
    }
    if (random() < 0.55) {
      baseSlots.push(`${hour}:30`);
    }
  }

  // Guarantee at least 3 base slots on any date before user bookings
  const fallbackSlots = ['17:30', '19:00', '20:30'];
  const combined = baseSlots.length >= 3 ? baseSlots : Array.from(new Set([...baseSlots, ...fallbackSlots])).sort();

  // Filter out already booked slots for this exact date
  const existing = getStoredReservations();
  const bookedTimesForDate = new Set(
    existing.filter((r) => r.date === dateStr).map((r) => r.time)
  );

  return combined.filter((slot) => !bookedTimesForDate.has(slot));
};

/**
 * Generates a unique booking reference ID like LL-849201.
 */
const generateBookingRef = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `LL-${code}`;
};

/**
 * Submits a booking form, persists it to localStorage, and returns the created record.
 */
export const submitAPI = (formData: {
  date: string;
  time: string;
  guests: number;
  occasion: string;
  seating: string;
  fullName: string;
  email: string;
  specialRequests: string;
}):
  | { success: true; reservation: typeof formData & { id: string; createdAt: string } }
  | { success: false; error: string } => {
  try {
    const existing = getStoredReservations();
    // Guard against race-condition double booking
    const alreadyBooked = existing.some(
      (r) => r.date === formData.date && r.time === formData.time
    );
    if (alreadyBooked) {
      return { success: false, error: 'This time slot was just booked. Please select another time.' };
    }

    const newReservation = {
      ...formData,
      id: generateBookingRef(),
      createdAt: new Date().toISOString()
    };

    const updated = [newReservation, ...existing];
    saveStoredReservations(updated);
    return { success: true, reservation: newReservation };
  } catch (err) {
    return { success: false, error: 'Unable to save your reservation. Please try again.' };
  }
};

/* ============================================================================
 * 2. REDUCER FOR AVAILABLE TIMES (CAPSTONE REQUIREMENT)
 * ============================================================================ */

export const initializeTimes = () => {
  const today = getTodayString();
  return fetchAPI(today);
};

export const updateTimes = (
  state: string[],
  action: { type: string; date?: string }
) => {
  switch (action.type) {
    case 'DATE_CHANGED':
    case 'REFRESH_TIMES':
      return action.date ? fetchAPI(action.date) : state;
    default:
      return state;
  }
};

/* ============================================================================
 * 3. STATIC CONTENT & BESPOKE SVG ARTWORK
 * ============================================================================ */

const SPECIALS_DATA = [
  {
    id: 'greek-salad',
    title: 'Greek Salad',
    price: '$12.99',
    description:
      'The famous Greek salad of crispy lettuce, peppers, olives, and our Chicago-style feta cheese, garnished with crunchy garlic and rosemary croutons.',
    accentBg: 'from-[#495E57]/15 to-[#F4CE14]/20',
    badge: 'Chef’s Pick'
  },
  {
    id: 'bruschetta',
    title: 'Bruschetta',
    price: '$5.99',
    description:
      'Our Bruschetta is made from grilled artisan bread that has been smeared with roasted garlic and seasoned with heirloom tomatoes, basil, and olive oil.',
    accentBg: 'from-[#EE9972]/20 to-[#FBDABB]/30',
    badge: 'Fan Favorite'
  },
  {
    id: 'lemon-dessert',
    title: 'Lemon Dessert',
    price: '$5.00',
    description:
      'This comes straight from grandma’s recipe book. Every last ingredient has been sourced and is as authentic as can be imagined—bright, silky, and zesty.',
    accentBg: 'from-[#F4CE14]/25 to-[#FBDABB]/30',
    badge: 'House Classic'
  }
];

const TESTIMONIALS_DATA = [
  {
    id: 1,
    name: 'Elena Rostova',
    handle: '@elenadines',
    rating: 5,
    quote: 'The bruschetta and lemon dessert transported me straight back to the Mediterranean coast. Warm service and cozy Chicago ambiance!'
  },
  {
    id: 2,
    name: 'Marcus Vance',
    handle: '@marcus_chi',
    rating: 5,
    quote: 'Booked an outdoor patio table for our anniversary—seamless online reservation and the Greek salad was the freshest in the city.'
  },
  {
    id: 3,
    name: 'Priya Patel',
    handle: '@priyaeats',
    rating: 5,
    quote: 'Mario and Adrian have created something truly special. Authentic family recipes with a modern twist. We come back every Friday.'
  },
  {
    id: 4,
    name: 'David Chen',
    handle: '@dchen_food',
    rating: 4,
    quote: 'Fantastic flavors, generous portions, and super easy table booking. Highly recommend reserving ahead for weekend evenings.'
  }
];

/**
 * Custom SVG Brand Logo for Little Lemon
 */
const LittleLemonLogo = ({ light = false }) => (
  <div className="flex items-center gap-2.5 select-none">
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="20" cy="20" r="19" fill={light ? '#F4CE14' : '#495E57'} />
      <path
        d="M27.5 12.5C23.5 9.5 16.5 10.5 12.5 14.5C8.5 18.5 8.5 24.5 12.5 27.5C16.5 30.5 23.5 29.5 27.5 25.5C31.5 21.5 31.5 15.5 27.5 12.5Z"
        fill={light ? '#495E57' : '#F4CE14'}
      />
      <path
        d="M20 11C21.5 8 25 7.5 27.5 9C25 11.5 22 12 20 11Z"
        fill={light ? '#EDEFEE' : '#86A789'}
      />
      <ellipse
        cx="17.5"
        cy="17.5"
        rx="2"
        ry="1"
        transform="rotate(-35 17.5 17.5)"
        fill="#FFFFFF"
        fillOpacity="0.65"
      />
    </svg>
    <div className="flex flex-col leading-none">
      <span
        className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${
          light ? 'text-[#F4CE14]' : 'text-[#495E57]'
        }`}
      >
        LITTLE LEMON
      </span>
      <span
        className={`text-[10px] uppercase tracking-[0.22em] font-semibold ${
          light ? 'text-[#EDEFEE]/80' : 'text-[#333333]/70'
        }`}
      >
        Chicago
      </span>
    </div>
  </div>
);

/**
 * Stylized SVG Food Illustrations for Specials & Hero (Zero broken image URLs)
 */
const DishIllustration = ({ type }: { type: string }) => {
  if (type === 'greek-salad') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full object-cover" aria-hidden="true">
        <rect width="320" height="200" fill="#E8EFEA" />
        <circle cx="160" cy="108" r="74" fill="#FFFFFF" stroke="#495E57" strokeWidth="3" />
        <circle cx="160" cy="108" r="62" fill="#5A8F5B" opacity="0.85" />
        <circle cx="135" cy="95" r="14" fill="#D94F3D" />
        <circle cx="182" cy="118" r="13" fill="#D94F3D" />
        <circle cx="165" cy="82" r="12" fill="#E6644E" />
        <rect x="148" y="96" width="24" height="20" rx="3" fill="#FFFDF7" stroke="#E5E0D0" strokeWidth="2" />
        <rect x="122" y="114" width="18" height="15" rx="2" fill="#FFFDF7" stroke="#E5E0D0" strokeWidth="2" />
        <circle cx="186" cy="92" r="7" fill="#2E293A" />
        <circle cx="142" cy="134" r="6.5" fill="#2E293A" />
        <circle cx="174" cy="138" r="6" fill="#2E293A" />
        <path d="M115 88 Q160 60 205 90" stroke="#F4CE14" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (type === 'bruschetta') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full object-cover" aria-hidden="true">
        <rect width="320" height="200" fill="#FBF0E6" />
        <rect x="45" y="130" width="230" height="24" rx="12" fill="#6E473B" />
        <ellipse cx="110" cy="115" rx="46" ry="20" fill="#D49A6A" stroke="#8C5A3C" strokeWidth="3" />
        <ellipse cx="110" cy="111" rx="38" ry="13" fill="#FFF6E5" />
        <circle cx="96" cy="108" r="7" fill="#D94F3D" />
        <circle cx="112" cy="106" r="8" fill="#E85D4A" />
        <circle cx="126" cy="111" r="7" fill="#C93F2E" />
        <path d="M106 102 Q114 92 122 100" fill="#495E57" />

        <ellipse cx="210" cy="115" rx="46" ry="20" fill="#D49A6A" stroke="#8C5A3C" strokeWidth="3" />
        <ellipse cx="210" cy="111" rx="38" ry="13" fill="#FFF6E5" />
        <circle cx="196" cy="110" r="7" fill="#E85D4A" />
        <circle cx="212" cy="105" r="8" fill="#D94F3D" />
        <circle cx="225" cy="111" r="7" fill="#C93F2E" />
        <path d="M204 100 Q212 90 220 99" fill="#495E57" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 200" className="w-full h-full object-cover" aria-hidden="true">
      <rect width="320" height="200" fill="#FDF8E4" />
      <ellipse cx="160" cy="142" rx="82" ry="22" fill="#FFFFFF" stroke="#E2E5E3" strokeWidth="3" />
      <path d="M105 135 L160 72 L215 135 Z" fill="#F4CE14" stroke="#E0B800" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M105 135 L215 135 L210 144 L110 144 Z" fill="#C88D55" />
      <circle cx="160" cy="72" r="10" fill="#FFFFFF" />
      <circle cx="152" cy="76" r="7" fill="#FFFFFF" />
      <circle cx="168" cy="76" r="7" fill="#FFFFFF" />
      <path d="M166 64 Q182 54 185 68 Q174 72 166 64 Z" fill="#495E57" />
      <circle cx="218" cy="128" r="14" fill="#F4CE14" stroke="#FFFDF5" strokeWidth="3" />
    </svg>
  );
};

/* ============================================================================
 * 4. MAIN APPLICATION COMPONENT
 * ============================================================================ */

export default function Little_lemon_restaurant_capstone() {
  // Navigation state: 'home' | 'reservations' | 'confirmed'
  const [currentView, setCurrentView] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Toast notification state (replaces any alert/confirm)
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);

  // Reservations list from localStorage
  const [reservations, setReservations] = useState(() => getStoredReservations());

  // Most recently confirmed reservation
  const [latestBooking, setLatestBooking] = useState<
    Extract<ReturnType<typeof submitAPI>, { success: true }>['reservation'] | null
  >(null);

  // Available times managed via useReducer
  const [availableTimes, dispatchTimes] = useReducer(updateTimes, [], initializeTimes);

  // Live region announcement for screen readers
  const [ariaAnnouncement, setAriaAnnouncement] = useState('');

  const mainRef = useRef(null);

  // Show a non-blocking toast message
  const showToast = (message: string, type = 'info') => {
    setToast({ message, type });
    setAriaAnnouncement(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Helper to navigate and scroll to top
  const navigateTo = (view: 'home' | 'reservations' | 'confirmed', sectionId: string | null = null) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (view === 'home' && sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  };

  // Handle successful booking submission
  const handleBookingSuccess = (
    reservation: Extract<ReturnType<typeof submitAPI>, { success: true }>['reservation']
  ) => {
    setLatestBooking(reservation);
    setReservations(getStoredReservations());
    dispatchTimes({ type: 'REFRESH_TIMES', date: reservation.date });
    setAriaAnnouncement(
      `Reservation confirmed for ${reservation.fullName} on ${reservation.date} at ${reservation.time}. Reference ${reservation.id}.`
    );
    navigateTo('confirmed');
  };

  // Handle cancelling a reservation (frees the time slot immediately)
  const handleCancelReservation = (reservationId: string, reservationDate: string) => {
    const updated = reservations.filter((r) => r.id !== reservationId);
    saveStoredReservations(updated);
    setReservations(updated);
    dispatchTimes({ type: 'REFRESH_TIMES', date: reservationDate });
    if (latestBooking && latestBooking.id === reservationId) {
      setLatestBooking(null);
    }
    showToast(`Reservation ${reservationId} has been cancelled and the time slot is now available.`, 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#333333] font-body antialiased selection:bg-[#F4CE14] selection:text-[#333333]">
      {/* Google Fonts & Custom Design Tokens */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Karla:wght@400;500;600;700;800&family=Markazi+Text:wght@400;500;600;700&display=swap');
        .font-display { font-family: 'Markazi Text', Georgia, serif; }
        .font-body { font-family: 'Karla', -apple-system, BlinkMacSystemFont, sans-serif; }
      `}</style>

      {/* Skip to main content link for keyboard/screen-reader accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#F4CE14] focus:text-[#333333] focus:font-bold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#495E57]"
      >
        Skip to main content
      </a>

      {/* Accessible aria-live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {ariaAnnouncement}
      </div>

      {/* Non-blocking Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-md flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border bg-[#333333] text-white border-[#495E57] animate-fade-in"
        >
          <CheckCircle2 className="w-5 h-5 text-[#F4CE14] shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium">{toast.message}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-auto p-1 rounded hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4CE14]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ====================================================================
       * HEADER & RESPONSIVE NAVIGATION
       * ==================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#EDEFEE]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-label="Little Lemon Home"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57] rounded-lg p-1"
          >
            <LittleLemonLogo />
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1 lg:gap-2">
            {[
              { label: 'Home', action: () => navigateTo('home'), active: currentView === 'home' },
              { label: 'About', action: () => navigateTo('home', 'about-section'), active: false },
              { label: 'Menu', action: () => navigateTo('home', 'specials-section'), active: false },
              {
                label: 'Reservations',
                action: () => navigateTo('reservations'),
                active: currentView === 'reservations'
              },
              {
                label: 'Order Online',
                action: () => showToast('Online delivery ordering opens daily at 11:00 AM CST.'),
                active: false
              },
              {
                label: 'Login',
                action: () =>
                  reservations.length > 0
                    ? navigateTo('confirmed')
                    : showToast('Member portal coming soon! You can manage bookings under Reservations.'),
                active: currentView === 'confirmed'
              }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                aria-current={item.active ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57] ${
                  item.active
                    ? 'bg-[#495E57] text-white'
                    : 'text-[#333333] hover:bg-[#EDEFEE] hover:text-[#495E57]'
                }`}
              >
                {item.label}
              </button>
            ))}

            {reservations.length > 0 && (
              <button
                type="button"
                onClick={() => navigateTo('confirmed')}
                aria-label={`View your ${reservations.length} upcoming reservations`}
                className="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#F4CE14] text-[#333333] hover:bg-[#e5bf0d] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57]"
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>My Bookings ({reservations.length})</span>
              </button>
            )}
          </nav>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2.5 rounded-lg text-[#495E57] hover:bg-[#EDEFEE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57]"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="md:hidden bg-white border-t border-[#EDEFEE] px-4 pt-2 pb-5 space-y-1 shadow-lg"
          >
            {[
              { label: 'Home', action: () => navigateTo('home'), active: currentView === 'home' },
              { label: 'About', action: () => navigateTo('home', 'about-section'), active: false },
              { label: 'Menu', action: () => navigateTo('home', 'specials-section'), active: false },
              {
                label: 'Reservations',
                action: () => navigateTo('reservations'),
                active: currentView === 'reservations'
              },
              {
                label: 'Order Online',
                action: () => {
                  setMobileMenuOpen(false);
                  showToast('Online delivery ordering opens daily at 11:00 AM CST.');
                },
                active: false
              },
              {
                label: `My Bookings (${reservations.length})`,
                action: () => navigateTo('confirmed'),
                active: currentView === 'confirmed'
              }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                aria-current={item.active ? 'page' : undefined}
                className={`w-full text-left px-4 py-3 rounded-lg text-base font-bold transition-colors ${
                  item.active
                    ? 'bg-[#495E57] text-white'
                    : 'text-[#333333] hover:bg-[#EDEFEE]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* ====================================================================
       * MAIN CONTENT (CLIENT-SIDE VIEW SWITCHING)
       * ==================================================================== */}
      <main id="main-content" ref={mainRef} className="flex-1">
        {(() => {
          switch (currentView) {
            case 'reservations':
              return (
                <BookingPage
                  availableTimes={availableTimes}
                  dispatchTimes={dispatchTimes}
                  onBookingSuccess={handleBookingSuccess}
                  onBackHome={() => navigateTo('home')}
                />
              );
            case 'confirmed':
              return (
                <ConfirmedBookingPage
                  latestBooking={latestBooking}
                  reservations={reservations}
                  onBookAnother={() => navigateTo('reservations')}
                  onBackHome={() => navigateTo('home')}
                  onCancelReservation={handleCancelReservation}
                />
              );
            case 'home':
            default:
              return (
                <HomePage
                  onReserveClick={() => navigateTo('reservations')}
                  onOrderDelivery={(dishName: string) =>
                    showToast(`Added "${dishName}" to your delivery inquiry!`)
                  }
                />
              );
          }
        })()}
      </main>

      {/* ====================================================================
       * SEMANTIC FOOTER
       * ==================================================================== */}
      <footer className="bg-[#495E57] text-[#EDEFEE] mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand Column */}
            <div className="space-y-4">
              <LittleLemonLogo light />
              <p className="text-sm text-[#EDEFEE]/80 leading-relaxed">
                A family-owned Mediterranean restaurant in the heart of Chicago, serving traditional
                recipes crafted with a fresh, modern twist.
              </p>
            </div>

            {/* Doormat Navigation */}
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F4CE14] mb-3">
                Navigation
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('home')}
                    className="hover:text-[#F4CE14] transition-colors focus:outline-none focus-visible:underline"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('home', 'about-section')}
                    className="hover:text-[#F4CE14] transition-colors focus:outline-none focus-visible:underline"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('home', 'specials-section')}
                    className="hover:text-[#F4CE14] transition-colors focus:outline-none focus-visible:underline"
                  >
                    Weekly Specials
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('reservations')}
                    className="hover:text-[#F4CE14] transition-colors focus:outline-none focus-visible:underline"
                  >
                    Reserve a Table
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('confirmed')}
                    className="hover:text-[#F4CE14] transition-colors focus:outline-none focus-visible:underline"
                  >
                    My Reservations
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F4CE14] mb-3">
                Contact
              </h2>
              <address className="not-italic space-y-2.5 text-sm text-[#EDEFEE]/90">
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#F4CE14] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>2418 N Clark St, Chicago, IL 60614</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#F4CE14] shrink-0" aria-hidden="true" />
                  <span>(312) 555-0194</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#F4CE14] shrink-0" aria-hidden="true" />
                  <span>hello@littlelemonchicago.com</span>
                </p>
              </address>
            </div>

            {/* Social Media */}
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F4CE14] mb-3">
                Follow Us
              </h2>
              <p className="text-sm text-[#EDEFEE]/80 mb-4">
                Open Tuesday – Sunday: 5:00 PM – 11:00 PM
              </p>
              <div className="flex items-center gap-3">
                {[
                  { icon: Instagram, label: 'Little Lemon on Instagram' },
                  { icon: Facebook, label: 'Little Lemon on Facebook' },
                  { icon: Twitter, label: 'Little Lemon on Twitter' }
                ].map(({ icon: Icon, label }) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={label}
                    onClick={() => showToast(`Opening ${label}...`)}
                    className="p-2.5 rounded-full bg-white/10 hover:bg-[#F4CE14] hover:text-[#333333] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4CE14]"
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EDEFEE]/70">
            <p>© {new Date().getFullYear()} Little Lemon Restaurant, Chicago. All rights reserved.</p>
            <p>Meta Front-End Developer Capstone Project</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ============================================================================
 * 5. HOME PAGE VIEW
 * ============================================================================ */

function HomePage({
  onReserveClick,
  onOrderDelivery
}: {
  onReserveClick: () => void;
  onOrderDelivery: (dishName: string) => void;
}) {
  return (
    <>
      {/* Hero Section */}
      <section aria-labelledby="hero-heading" className="bg-[#495E57] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <h1
                  id="hero-heading"
                  className="font-display text-6xl sm:text-7xl font-bold text-[#F4CE14] leading-[0.95]"
                >
                  Little Lemon
                </h1>
                <p className="font-display text-3xl sm:text-4xl text-white mt-1">Chicago</p>
              </div>
              <p className="text-base sm:text-lg text-[#EDEFEE]/90 max-w-xl leading-relaxed">
                We are a family-owned Mediterranean restaurant, focused on traditional recipes
                served with a modern twist. Join us in Lincoln Park for fresh seasonal dishes,
                handcrafted cocktails, and warm hospitality.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onReserveClick}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#F4CE14] text-[#333333] font-bold text-base shadow-md hover:bg-[#e5bf0d] active:scale-[0.99] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#495E57]"
                >
                  <Calendar className="w-5 h-5" aria-hidden="true" />
                  <span>Reserve a Table</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#specials-section"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl border border-white/30 text-white font-semibold text-base hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4CE14]"
                >
                  Explore Menu
                </a>
              </div>
            </div>

            {/* Food Showcase Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden bg-[#3b4d47] border border-white/15 shadow-2xl">
                <div className="aspect-[4/3] w-full">
                  <DishIllustration type="bruschetta" />
                </div>
                <div className="p-5 bg-[#333333]/90 backdrop-blur flex items-center justify-between gap-4">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F4CE14] text-[#333333] mb-1">
                      Tonight’s Feature
                    </span>
                    <p className="font-display text-2xl text-white leading-tight">
                      Artisan Mediterranean Mezze
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#EDEFEE]/75">Dinner Service</p>
                    <p className="text-sm font-bold text-[#F4CE14]">5:00 PM – 11:00 PM</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Weekly Specials Section */}
      <section
        id="specials-section"
        aria-labelledby="specials-heading"
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#EE9972] mb-1">
              Fresh from our kitchen
            </p>
            <h2
              id="specials-heading"
              className="font-display text-4xl sm:text-5xl font-bold text-[#333333]"
            >
              This Week’s Specials!
            </h2>
          </div>
          <button
            type="button"
            onClick={onReserveClick}
            className="self-start sm:self-auto px-6 py-3 rounded-2xl bg-[#F4CE14] text-[#333333] font-bold text-sm hover:bg-[#e5bf0d] transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57]"
          >
            Book for Dinner
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {SPECIALS_DATA.map((item) => (
            <article
              key={item.id}
              className="flex flex-col rounded-2xl overflow-hidden bg-[#EDEFEE] border border-[#333333]/10 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="relative h-48 w-full overflow-hidden">
                <DishIllustration type={item.id} />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-[#495E57] text-white shadow">
                  {item.badge}
                </span>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-2 mb-3">
                  <h3 className="font-display text-3xl font-bold text-[#333333] leading-none">
                    {item.title}
                  </h3>
                  <span className="text-base font-extrabold text-[#EE9972]">{item.price}</span>
                </div>
                <p className="text-sm text-[#495E57] leading-relaxed flex-1 mb-6">
                  {item.description}
                </p>
                <button
                  type="button"
                  onClick={() => onOrderDelivery(item.title)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#333333] hover:text-[#495E57] group focus:outline-none focus-visible:underline"
                >
                  <span>Order a delivery</span>
                  <Bike
                    className="w-4 h-4 text-[#495E57] group-hover:translate-x-1 transition-transform"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Testimonials Section */}
      <section
        aria-labelledby="testimonials-heading"
        className="bg-[#EDEFEE] py-16 sm:py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#495E57] mb-1">
              Guest Reviews
            </p>
            <h2
              id="testimonials-heading"
              className="font-display text-4xl sm:text-5xl font-bold text-[#333333]"
            >
              What Our Guests Say
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TESTIMONIALS_DATA.map((review) => (
              <article
                key={review.id}
                className="bg-white rounded-2xl p-6 shadow-sm border border-[#333333]/5 flex flex-col justify-between"
              >
                <div>
                  <div
                    className="flex items-center gap-1 mb-4"
                    aria-label={`Rated ${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < review.rating
                            ? 'fill-[#F4CE14] text-[#F4CE14]'
                            : 'text-[#EDEFEE] fill-[#EDEFEE]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#333333]/85 leading-relaxed mb-5">
                    “{review.quote}”
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-[#EDEFEE]">
                  <div
                    className="w-10 h-10 rounded-full bg-[#495E57] text-[#F4CE14] font-bold flex items-center justify-center text-sm shrink-0"
                    aria-hidden="true"
                  >
                    {review.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#333333]">{review.name}</p>
                    <p className="text-xs text-[#495E57]">{review.handle}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* About Section: Mario & Adrian */}
      <section
        id="about-section"
        aria-labelledby="about-heading"
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#EE9972] mb-1">
                Our Story
              </p>
              <h2
                id="about-heading"
                className="font-display text-5xl font-bold text-[#333333] leading-none"
              >
                Little Lemon
              </h2>
              <p className="font-display text-3xl text-[#495E57]">Chicago</p>
            </div>
            <p className="text-base text-[#333333]/85 leading-relaxed">
              Little Lemon is owned by two Italian brothers, <strong>Mario</strong> and{' '}
              <strong>Adrian</strong>, who moved to the United States to pursue their shared dream
              of owning a neighborhood restaurant.
            </p>
            <p className="text-base text-[#333333]/85 leading-relaxed">
              To craft the menu, Mario relies on family recipes and his experience as a chef in
              Italy. Adrian handles all the marketing for the restaurant and led the effort to
              expand the menu beyond classic Italian to incorporate additional cuisines from the
              Mediterranean region.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onReserveClick}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#495E57] text-white font-bold text-sm hover:bg-[#3a4b45] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4CE14]"
              >
                <Utensils className="w-4 h-4 text-[#F4CE14]" aria-hidden="true" />
                <span>Dine With Us</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#495E57] p-6 text-white flex flex-col justify-between min-h-[240px] shadow-lg">
                <ChefHat className="w-10 h-10 text-[#F4CE14]" aria-hidden="true" />
                <div>
                  <p className="font-display text-3xl text-[#F4CE14]">Chef Mario</p>
                  <p className="text-xs text-[#EDEFEE]/85 mt-1">
                    Executive Chef &amp; Co-Founder. Specializes in heirloom Mediterranean recipes.
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-[#FBDABB] p-6 text-[#333333] flex flex-col justify-between min-h-[240px] shadow-lg mt-8">
                <Sparkles className="w-10 h-10 text-[#495E57]" aria-hidden="true" />
                <div>
                  <p className="font-display text-3xl text-[#333333]">Adrian</p>
                  <p className="text-xs text-[#333333]/80 mt-1">
                    Co-Founder &amp; Hospitality Lead. Curating seasonal menus and guest experiences.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ============================================================================
 * 6. RESERVATIONS / BOOKING PAGE WITH FULL VALIDATION & ACCESSIBILITY
 * ============================================================================ */

const OCCASIONS = ['Casual', 'Birthday', 'Anniversary', 'Engagement', 'Business'];

function BookingPage({ availableTimes, dispatchTimes, onBookingSuccess, onBackHome }: {
  availableTimes: string[];
  dispatchTimes: (action: { type: string; date?: string }) => void;
  onBookingSuccess: (reservation: Extract<ReturnType<typeof submitAPI>, { success: true }>['reservation']) => void;
  onBackHome: () => void;
}) {
  const today = getTodayString();

  // Form State
  const [date, setDate] = useState(today);
  const [time, setTime] = useState(availableTimes[0] || '');
  const [guests, setGuests] = useState(2);
  const [occasion, setOccasion] = useState('Casual');
  const [seating, setSeating] = useState('Indoor Dining');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  // Touched state for progressive error display
  const [touched, setTouched] = useState<Partial<Record<
    'date' | 'time' | 'guests' | 'fullName' | 'email' | 'specialRequests',
    boolean
  >>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Keep selected time synced whenever availableTimes updates for a new date
  useEffect(() => {
    if (availableTimes.length === 0) {
      setTime('');
    } else if (!availableTimes.includes(time)) {
      setTime(availableTimes[0]);
    }
  }, [availableTimes, time]);

  // Handle date change & dispatch to reducer
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextDate = e.target.value;
    setDate(nextDate);
    setTouched((prev) => ({ ...prev, date: true }));
    if (nextDate && nextDate >= today) {
      dispatchTimes({ type: 'DATE_CHANGED', date: nextDate });
    }
  };

  // Comprehensive validation logic
  const errors = useMemo(() => {
    const errs: Record<string, string> = {};

    if (!date) {
      errs.date = 'Please select a reservation date.';
    } else if (date < today) {
      errs.date = 'Past dates cannot be booked. Please choose today or a future date.';
    }

    if (availableTimes.length === 0) {
      errs.time = 'All time slots are fully booked for this date. Please select another date.';
    } else if (!time || !availableTimes.includes(time)) {
      errs.time = 'Please choose an available dining time.';
    }

    const guestNum = Number(guests);
    if (!guests || Number.isNaN(guestNum) || !Number.isInteger(guestNum)) {
      errs.guests = 'Please enter a valid whole number of guests.';
    } else if (guestNum < 1) {
      errs.guests = 'At least 1 guest is required for a reservation.';
    } else if (guestNum > 10) {
      errs.guests = 'Online bookings are limited to 10 guests. For larger parties, please call (312) 555-0194.';
    }

    if (!fullName.trim()) {
      errs.fullName = 'Full name is required.';
    } else if (fullName.trim().length < 2) {
      errs.fullName = 'Please enter at least 2 characters for your name.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email.trim()) {
      errs.email = 'Email address is required for booking confirmation.';
    } else if (!emailRegex.test(email.trim())) {
      errs.email = 'Please enter a valid email address (e.g., alex@example.com).';
    }

    if (specialRequests.length > 200) {
      errs.specialRequests = 'Special requests must be 200 characters or fewer.';
    }

    return errs;
  }, [date, today, availableTimes, time, guests, fullName, email, specialRequests]);

  const isFormValid = Object.keys(errors).length === 0;

  const markTouched = (field: 'date' | 'time' | 'guests' | 'fullName' | 'email' | 'specialRequests') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError('');

    // Mark all fields touched if user forces submit
    setTouched({
      date: true,
      time: true,
      guests: true,
      fullName: true,
      email: true,
      specialRequests: true
    });

    if (!isFormValid) return;

    setIsSubmitting(true);

    // Simulated async network submission for realistic UX
    setTimeout(() => {
      const result = submitAPI({
        date,
        time,
        guests: Number(guests),
        occasion,
        seating,
        fullName: fullName.trim(),
        email: email.trim(),
        specialRequests: specialRequests.trim()
      });

      setIsSubmitting(false);

      if (result.success) {
        onBookingSuccess(result.reservation);
      } else {
        setSubmitError(result.error);
        dispatchTimes({ type: 'REFRESH_TIMES', date });
      }
    }, 650);
  };

  return (
    <div className="bg-[#EDEFEE]/60 min-h-full py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#495E57] hover:text-[#333333] mb-6 focus:outline-none focus-visible:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        {/* Page Header Banner */}
        <div className="bg-[#495E57] text-white rounded-2xl p-6 sm:p-10 mb-8 shadow-md">
          <h1 className="font-display text-5xl sm:text-6xl font-bold text-[#F4CE14] leading-none">
            Reserve a Table
          </h1>
          <p className="text-[#EDEFEE]/90 mt-2 max-w-2xl text-sm sm:text-base">
            Book your Mediterranean dining experience at Little Lemon Chicago. Real-time
            availability updates automatically as you select your preferred date.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Booking Form */}
          <section
            aria-labelledby="booking-form-heading"
            className="lg:col-span-8 bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#333333]/10"
          >
            <h2 id="booking-form-heading" className="font-display text-3xl font-bold text-[#333333] mb-6">
              Reservation Details
            </h2>

            {submitError && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Row 1: Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Date */}
                <div>
                  <label
                    htmlFor="res-date"
                    className="block text-sm font-bold text-[#333333] mb-1.5"
                  >
                    Date <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="res-date"
                      name="date"
                      type="date"
                      min={today}
                      required
                      value={date}
                      onChange={handleDateChange}
                      onBlur={() => markTouched('date')}
                      aria-label="Reservation Date"
                      aria-invalid={Boolean(touched.date && errors.date)}
                      aria-describedby={touched.date && errors.date ? 'res-date-error' : undefined}
                      className={`w-full px-4 py-3 rounded-xl border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57] ${
                        touched.date && errors.date
                          ? 'border-red-500 bg-red-50/40'
                          : 'border-[#333333]/20'
                      }`}
                    />
                  </div>
                  {touched.date && errors.date && (
                    <p id="res-date-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.date}</span>
                    </p>
                  )}
                </div>

                {/* Time */}
                <div>
                  <label
                    htmlFor="res-time"
                    className="block text-sm font-bold text-[#333333] mb-1.5"
                  >
                    Time <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <select
                    id="res-time"
                    name="time"
                    required
                    disabled={availableTimes.length === 0}
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      markTouched('time');
                    }}
                    onBlur={() => markTouched('time')}
                    aria-label="Reservation Time"
                    aria-invalid={Boolean((touched.time || availableTimes.length === 0) && errors.time)}
                    aria-describedby={
                      (touched.time || availableTimes.length === 0) && errors.time
                        ? 'res-time-error'
                        : undefined
                    }
                    className={`w-full px-4 py-3 rounded-xl border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57] disabled:bg-[#EDEFEE] disabled:text-[#333333]/50 ${
                      (touched.time || availableTimes.length === 0) && errors.time
                        ? 'border-red-500 bg-red-50/40'
                        : 'border-[#333333]/20'
                    }`}
                  >
                    {availableTimes.length === 0 ? (
                      <option value="">No slots available</option>
                    ) : (
                      availableTimes.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))
                    )}
                  </select>
                  {(touched.time || availableTimes.length === 0) && errors.time && (
                    <p id="res-time-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.time}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Guests & Occasion */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Number of Guests */}
                <div>
                  <label
                    htmlFor="res-guests"
                    className="block text-sm font-bold text-[#333333] mb-1.5"
                  >
                    Number of Guests (1–10) <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="res-guests"
                    name="guests"
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={guests}
                    onChange={(e) => {
                      setGuests(Number(e.target.value));
                      markTouched('guests');
                    }}
                    onBlur={() => markTouched('guests')}
                    aria-label="Number of Guests"
                    aria-invalid={Boolean(touched.guests && errors.guests)}
                    aria-describedby={touched.guests && errors.guests ? 'res-guests-error' : undefined}
                    className={`w-full px-4 py-3 rounded-xl border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57] ${
                      touched.guests && errors.guests
                        ? 'border-red-500 bg-red-50/40'
                        : 'border-[#333333]/20'
                    }`}
                  />
                  {touched.guests && errors.guests && (
                    <p id="res-guests-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.guests}</span>
                    </p>
                  )}
                </div>

                {/* Occasion */}
                <div>
                  <label
                    htmlFor="res-occasion"
                    className="block text-sm font-bold text-[#333333] mb-1.5"
                  >
                    Occasion
                  </label>
                  <select
                    id="res-occasion"
                    name="occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    aria-label="Occasion"
                    className="w-full px-4 py-3 rounded-xl border border-[#333333]/20 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57]"
                  >
                    {OCCASIONS.map((occ) => (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Seating Preference Radio Group */}
              <fieldset>
                <legend className="block text-sm font-bold text-[#333333] mb-2">
                  Seating Preference
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['Indoor Dining', 'Outdoor Patio'].map((option) => {
                    const checked = seating === option;
                    return (
                      <label
                        key={option}
                        className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                          checked
                            ? 'border-[#495E57] bg-[#495E57]/5 ring-1 ring-[#495E57]'
                            : 'border-[#333333]/20 hover:bg-[#EDEFEE]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="seating"
                          value={option}
                          checked={checked}
                          onChange={(e) => setSeating(e.target.value)}
                          className="w-4 h-4 accent-[#495E57]"
                        />
                        <span className="text-sm font-bold text-[#333333]">{option}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Row 3: Full Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#EDEFEE]">
                <div>
                  <label
                    htmlFor="res-name"
                    className="block text-sm font-bold text-[#333333] mb-1.5"
                  >
                    Full Name <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="res-name"
                    name="fullName"
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g., Jordan Rivera"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      markTouched('fullName');
                    }}
                    onBlur={() => markTouched('fullName')}
                    aria-label="Full Name"
                    aria-invalid={Boolean(touched.fullName && errors.fullName)}
                    aria-describedby={touched.fullName && errors.fullName ? 'res-name-error' : undefined}
                    className={`w-full px-4 py-3 rounded-xl border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57] ${
                      touched.fullName && errors.fullName
                        ? 'border-red-500 bg-red-50/40'
                        : 'border-[#333333]/20'
                    }`}
                  />
                  {touched.fullName && errors.fullName && (
                    <p id="res-name-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.fullName}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="res-email"
                    className="block text-sm font-bold text-[#333333] mb-1.5"
                  >
                    Email Address <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="res-email"
                    name="email"
                    type="email"
                    required
                    placeholder="jordan@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      markTouched('email');
                    }}
                    onBlur={() => markTouched('email')}
                    aria-label="Email Address"
                    aria-invalid={Boolean(touched.email && errors.email)}
                    aria-describedby={touched.email && errors.email ? 'res-email-error' : undefined}
                    className={`w-full px-4 py-3 rounded-xl border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57] ${
                      touched.email && errors.email
                        ? 'border-red-500 bg-red-50/40'
                        : 'border-[#333333]/20'
                    }`}
                  />
                  {touched.email && errors.email && (
                    <p id="res-email-error" role="alert" className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Special Requests */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="res-requests"
                    className="block text-sm font-bold text-[#333333]"
                  >
                    Special Requests <span className="font-normal text-[#333333]/60">(Optional)</span>
                  </label>
                  <span
                    className={`text-xs font-semibold ${
                      specialRequests.length > 200 ? 'text-red-600' : 'text-[#495E57]'
                    }`}
                  >
                    {specialRequests.length}/200
                  </span>
                </div>
                <textarea
                  id="res-requests"
                  name="specialRequests"
                  rows={3}
                  maxLength={200}
                  placeholder="Allergies, high chair needed, window seat preference..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  aria-label="Special Requests"
                  className="w-full px-4 py-3 rounded-xl border border-[#333333]/20 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#495E57] resize-none"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  aria-label="Confirm Table Reservation"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-[#F4CE14] text-[#333333] font-extrabold text-base shadow-sm hover:bg-[#e5bf0d] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57] focus-visible:ring-offset-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>Confirming Reservation...</span>
                    </>
                  ) : (
                    <>
                      <span>Make Your Reservation</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Live Availability Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#333333]/10">
              <div className="flex items-center gap-2 text-[#495E57] mb-3">
                <Clock className="w-5 h-5" aria-hidden="true" />
                <h3 className="font-display text-2xl font-bold text-[#333333]">
                  Live Availability
                </h3>
              </div>
              <p className="text-xs font-semibold text-[#495E57] mb-4">
                {date && date >= today ? formatReadableDate(date) : 'Select a valid date'}
              </p>

              {availableTimes.length === 0 ? (
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-[#FBDABB]/50 border border-[#EE9972] text-sm text-[#333333]"
                >
                  <p className="font-bold">Fully Booked</p>
                  <p className="text-xs mt-1">
                    All tables for this date have been reserved. Try selecting another date to view
                    open times.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-[#333333]/75 mb-3">
                    <strong className="text-[#495E57]">{availableTimes.length}</strong> time{' '}
                    {availableTimes.length === 1 ? 'slot' : 'slots'} remaining:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {availableTimes.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setTime(slot);
                          markTouched('time');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57] ${
                          time === slot
                            ? 'bg-[#495E57] text-[#F4CE14]'
                            : 'bg-[#EDEFEE] text-[#333333] hover:bg-[#F4CE14]/40'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="bg-[#495E57] text-[#EDEFEE] rounded-2xl p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#F4CE14]">
                <Info className="w-5 h-5" aria-hidden="true" />
                <h3 className="font-display text-2xl font-bold">Dining Policy</h3>
              </div>
              <ul className="text-xs space-y-2 text-[#EDEFEE]/90 leading-relaxed">
                <li>• Tables are held for 15 minutes past your reservation time.</li>
                <li>• Free cancellation anytime from your My Bookings page.</li>
                <li>• Outdoor patio seating is weather-permitting.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. BOOKING CONFIRMATION & MY UPCOMING RESERVATIONS PAGE
 * ============================================================================ */

function ConfirmedBookingPage({
  latestBooking,
  reservations,
  onBookAnother,
  onBackHome,
  onCancelReservation
}: {
  latestBooking: Extract<ReturnType<typeof submitAPI>, { success: true }>['reservation'] | null;
  reservations: Extract<ReturnType<typeof submitAPI>, { success: true }>['reservation'][];
  onBookAnother: () => void;
  onBackHome: () => void;
  onCancelReservation: (reservationId: string, reservationDate: string) => void;
}) {
  // Track which reservation is awaiting inline cancel confirmation (no window.confirm)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  return (
    <div className="bg-[#EDEFEE]/60 min-h-full py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Confirmation Banner for Newly Created Booking */}
        {latestBooking && (
          <section
            aria-labelledby="confirmed-heading"
            className="bg-white rounded-2xl overflow-hidden shadow-md border border-[#495E57]/20"
          >
            <div className="bg-[#495E57] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-full bg-[#F4CE14] text-[#333333] shrink-0">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h1
                    id="confirmed-heading"
                    className="font-display text-4xl sm:text-5xl font-bold text-[#F4CE14] leading-none"
                  >
                    Booking Confirmed!
                  </h1>
                  <p className="text-sm text-[#EDEFEE]/90 mt-1">
                    We look forward to welcoming you to Little Lemon Chicago.
                  </p>
                </div>
              </div>
              <div className="bg-white/10 px-4 py-2.5 rounded-xl border border-white/15 self-start sm:self-center">
                <p className="text-[11px] uppercase tracking-wider text-[#EDEFEE]/75">
                  Reference ID
                </p>
                <p className="text-lg font-extrabold tracking-widest text-[#F4CE14]">
                  {latestBooking.id}
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
                <div className="p-3.5 rounded-xl bg-[#EDEFEE]/70">
                  <dt className="text-xs font-bold uppercase text-[#495E57] mb-1">Date</dt>
                  <dd className="font-bold text-[#333333]">{formatReadableDate(latestBooking.date)}</dd>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EDEFEE]/70">
                  <dt className="text-xs font-bold uppercase text-[#495E57] mb-1">Time</dt>
                  <dd className="font-bold text-[#333333]">{latestBooking.time}</dd>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EDEFEE]/70">
                  <dt className="text-xs font-bold uppercase text-[#495E57] mb-1">Guests</dt>
                  <dd className="font-bold text-[#333333]">
                    {latestBooking.guests} {latestBooking.guests === 1 ? 'Guest' : 'Guests'}
                  </dd>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EDEFEE]/70">
                  <dt className="text-xs font-bold uppercase text-[#495E57] mb-1">Occasion</dt>
                  <dd className="font-bold text-[#333333]">{latestBooking.occasion}</dd>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EDEFEE]/70">
                  <dt className="text-xs font-bold uppercase text-[#495E57] mb-1">Seating</dt>
                  <dd className="font-bold text-[#333333]">{latestBooking.seating}</dd>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EDEFEE]/70">
                  <dt className="text-xs font-bold uppercase text-[#495E57] mb-1">Guest Name</dt>
                  <dd className="font-bold text-[#333333]">{latestBooking.fullName}</dd>
                </div>
              </dl>

              <div className="mt-4 p-3.5 rounded-xl bg-[#EDEFEE]/50 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  <strong className="text-[#495E57]">Confirmation sent to:</strong>{' '}
                  {latestBooking.email}
                </span>
                {latestBooking.specialRequests && (
                  <span className="text-xs text-[#333333]/80 italic">
                    Note: “{latestBooking.specialRequests}”
                  </span>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onBookAnother}
                  className="px-6 py-3 rounded-2xl bg-[#F4CE14] text-[#333333] font-bold text-sm hover:bg-[#e5bf0d] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57]"
                >
                  Book Another Table
                </button>
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-6 py-3 rounded-2xl bg-[#EDEFEE] text-[#333333] font-bold text-sm hover:bg-[#dfe2e0] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#495E57]"
                >
                  Return to Home
                </button>
              </div>
            </div>
          </section>
        )}

        {/* My Upcoming Reservations List */}
        <section
          aria-labelledby="my-reservations-heading"
          className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#333333]/10"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2
                id="my-reservations-heading"
                className="font-display text-4xl font-bold text-[#333333] leading-none"
              >
                My Upcoming Reservations
              </h2>
              <p className="text-sm text-[#495E57] mt-1">
                Saved locally in your browser. Cancelling a booking immediately frees the time slot.
              </p>
            </div>
            {!latestBooking && (
              <button
                type="button"
                onClick={onBookAnother}
                className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-[#F4CE14] text-[#333333] font-bold text-sm hover:bg-[#e5bf0d] transition-colors"
              >
                + New Reservation
              </button>
            )}
          </div>

          {reservations.length === 0 ? (
            <div className="text-center py-12 px-4 rounded-xl bg-[#EDEFEE]/60 border border-dashed border-[#495E57]/30">
              <Calendar className="w-10 h-10 text-[#495E57]/60 mx-auto mb-3" aria-hidden="true" />
              <p className="font-bold text-[#333333]">No upcoming reservations yet</p>
              <p className="text-sm text-[#333333]/70 mt-1 mb-5">
                Ready for fresh Mediterranean flavors in Chicago?
              </p>
              <button
                type="button"
                onClick={onBookAnother}
                className="px-6 py-2.5 rounded-xl bg-[#495E57] text-white font-bold text-sm hover:bg-[#3a4b45] transition-colors"
              >
                Reserve a Table
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {reservations.map((res) => (
                <article
                  key={res.id}
                  className="p-5 rounded-xl border border-[#333333]/10 bg-[#EDEFEE]/40 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-extrabold bg-[#495E57] text-[#F4CE14]">
                        {res.id}
                      </span>
                      <span className="font-bold text-[#333333]">{res.fullName}</span>
                      <span className="text-xs text-[#495E57] font-semibold">
                        • {res.occasion} • {res.seating}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-[#333333]/85">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-[#495E57]" aria-hidden="true" />
                        {formatReadableDate(res.date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Clock className="w-4 h-4 text-[#495E57]" aria-hidden="true" />
                        {res.time}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#495E57]" aria-hidden="true" />
                        {res.guests} {res.guests === 1 ? 'Guest' : 'Guests'}
                      </span>
                    </div>
                  </div>

                  {/* Inline Cancel Confirmation */}
                  <div className="flex items-center gap-2 shrink-0">
                    {confirmCancelId === res.id ? (
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                        <span className="text-xs font-bold text-red-800">Cancel booking?</span>
                        <button
                          type="button"
                          onClick={() => {
                            onCancelReservation(res.id, res.date);
                            setConfirmCancelId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-800 text-xs font-bold hover:bg-red-100"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(res.id)}
                        aria-label={`Cancel reservation ${res.id} on ${res.date} at ${res.time}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-700 bg-white hover:bg-red-50 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}