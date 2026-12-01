/**
 * Date and time utility functions for booking system
 */

/**
 * Check if a date is in the past
 */
export function isPastDate(date: Date): boolean {
  return date < new Date();
}

/**
 * Check if a date is in the future
 */
export function isFutureDate(date: Date): boolean {
  return date > new Date();
}

/**
 * Add minutes to a date
 */
export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}

/**
 * Add days to a date
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Get the start of day (midnight)
 */
export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Get the end of day (23:59:59.999)
 */
export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

/**
 * Check if two date ranges overlap
 */
export function dateRangesOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 < end2 && end1 > start2;
}

/**
 * Format date for display (e.g., "Jan 15, 2026 at 2:30 PM")
 */
export function formatDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format date only (e.g., "Jan 15, 2026")
 */
export function formatDate(date: Date): string {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format time only (e.g., "2:30 PM")
 */
export function formatTime(date: Date): string {
  return date.toLocaleString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Parse ISO string to Date, handling timezone
 */
export function parseISODate(isoString: string): Date {
  return new Date(isoString);
}

/**
 * Check if a date is within a range
 */
export function isDateInRange(date: Date, start: Date, end: Date): boolean {
  return date >= start && date <= end;
}

/**
 * Get duration between two dates in minutes
 */
export function getDurationMinutes(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / 60000);
}

/**
 * Check if two dates are on the same day
 */
export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Generate time slots for a day
 * @param date The date to generate slots for
 * @param slotDuration Duration of each slot in minutes
 * @param startHour Starting hour (0-23)
 * @param endHour Ending hour (0-23)
 */
export function generateDaySlots(
  date: Date,
  slotDuration: number = 60,
  startHour: number = 9,
  endHour: number = 17
): Array<{ start: Date; end: Date }> {
  const slots: Array<{ start: Date; end: Date }> = [];
  const dayStart = new Date(date);
  dayStart.setHours(startHour, 0, 0, 0);

  const dayEnd = new Date(date);
  dayEnd.setHours(endHour, 0, 0, 0);

  let currentStart = new Date(dayStart);

  while (currentStart < dayEnd) {
    const currentEnd = addMinutes(currentStart, slotDuration);
    if (currentEnd <= dayEnd) {
      slots.push({
        start: new Date(currentStart),
        end: new Date(currentEnd),
      });
    }
    currentStart = currentEnd;
  }

  return slots;
}

/**
 * Check if a time slot is valid (end after start, duration reasonable)
 */
export function isValidTimeSlot(
  start: Date,
  end: Date,
  minDuration: number = 15,
  maxDuration: number = 480
): boolean {
  if (end <= start) return false;

  const duration = getDurationMinutes(start, end);
  return duration >= minDuration && duration <= maxDuration;
}

/**
 * Round time to nearest interval (e.g., round to 15 minutes)
 */
export function roundToNearestInterval(date: Date, intervalMinutes: number = 15): Date {
  const ms = 1000 * 60 * intervalMinutes;
  return new Date(Math.round(date.getTime() / ms) * ms);
}
