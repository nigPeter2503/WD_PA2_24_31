// The schedule rules of docs/api/04-schedule.md: from a time to milestones, busy times,
// clash reasons and suggestions. Used by the clash check, proposals, a change of time and deposits.

import { db, packageById, roomById, staffWithSkill } from './store.mjs';
import { isBlank, isDate, isTime, toMinutes, fromMinutes, MSG_DATE, MSG_TIME } from './util.mjs';

/** The fixed daily break; not a setting. */
export const BREAK = { from: '12:00', to: '13:00', label: 'Nghỉ trưa' };

const overlaps = (aFrom, aTo, bFrom, bTo) => aFrom < bTo && bFrom < aTo;
const capitalLabel = (kind) => (kind === 'makeup' ? 'Makeup' : 'Chụp');
const lowerLabel = (kind) => (kind === 'makeup' ? 'makeup' : 'chụp');

/**
 * Milestones for a shoot starting at `time`: make-up (the 60 minutes before, only when a
 * make-up artist is given), then the shoot (the package's length, in the room).
 */
export function buildMilestones({ time, packageId, makeupArtistId, photographerId, roomId }) {
  const start = toMinutes(time);
  const pkg = packageById(packageId);
  const milestones = [];
  if (!isBlank(makeupArtistId)) {
    const artist = staffWithSkill(makeupArtistId, 'makeup');
    milestones.push({
      kind: 'makeup', from: fromMinutes(start - 60), to: fromMinutes(start),
      staffId: artist.id, staffName: artist.name, roomId: null, place: 'Khu makeup',
    });
  }
  const photographer = staffWithSkill(photographerId, 'photographer');
  const room = roomById(roomId);
  milestones.push({
    kind: 'shoot', from: fromMinutes(start), to: fromMinutes(start + pkg.durationMinutes),
    staffId: photographer.id, staffName: photographer.name, roomId: room.id, place: room.name,
  });
  return milestones;
}

/** Sorted periods with touching or overlapping ones joined. */
function joinPeriods(periods) {
  const sorted = periods.map((p) => ({ from: toMinutes(p.from), to: toMinutes(p.to) })).sort((a, b) => a.from - b.from);
  const joined = [];
  for (const p of sorted) {
    const last = joined[joined.length - 1];
    if (last && p.from <= last.to) last.to = Math.max(last.to, p.to);
    else joined.push({ ...p });
  }
  return joined;
}

/**
 * Why the milestones clash on `date`, as full sentences, in milestone order and, within a
 * milestone, in the order person, room, break, opening hours. [] when they are free.
 * The jobs of `excludeBookingId` (a booking checked again) do not count.
 */
export function clashReasons(date, milestones, excludeBookingId = null) {
  const jobs = db.jobs.filter((j) => j.date === date && (excludeBookingId === null || j.bookingId !== excludeBookingId));
  const { openTime, closeTime } = db.settings;
  const reasons = [];
  for (const m of milestones) {
    const from = toMinutes(m.from);
    const to = toMinutes(m.to);
    for (const busy of joinPeriods(jobs.filter((j) => j.staffId === m.staffId))) {
      if (overlaps(from, to, busy.from, busy.to)) {
        reasons.push(`${m.staffName} bận ${fromMinutes(busy.from)}–${fromMinutes(busy.to)}, trùng giờ ${lowerLabel(m.kind)} ${m.from}–${m.to}.`);
      }
    }
    if (m.roomId) {
      const roomJobs = jobs.filter((j) => j.place === m.place).sort((a, b) => toMinutes(a.from) - toMinutes(b.from));
      for (const j of roomJobs) {
        if (overlaps(from, to, toMinutes(j.from), toMinutes(j.to))) {
          reasons.push(`${m.place} bận ${j.from}–${j.to}, trùng giờ chụp ${m.from}–${m.to}.`);
        }
      }
    }
    if (overlaps(from, to, toMinutes(BREAK.from), toMinutes(BREAK.to))) {
      reasons.push(`${capitalLabel(m.kind)} ${m.from}–${m.to} trùng giờ nghỉ trưa ${BREAK.from}–${BREAK.to}.`);
    }
    if (from < toMinutes(openTime) || to > toMinutes(closeTime)) {
      reasons.push(`${capitalLabel(m.kind)} ${m.from}–${m.to} nằm ngoài giờ mở cửa ${openTime}–${closeTime}.`);
    }
  }
  return reasons;
}

function suggestionText(milestones) {
  const makeup = milestones.find((m) => m.kind === 'makeup');
  const shoot = milestones.find((m) => m.kind === 'shoot');
  const shootPart = `${shoot.from}–${shoot.to} với ${shoot.staffName} tại ${shoot.place}.`;
  return makeup
    ? `Makeup ${makeup.from}–${makeup.to} với ${makeup.staffName}, chụp ${shootPart}`
    : `Chụp ${shootPart}`;
}

/** The first three whole-hour starts of the day, from the opening time on, at which every milestone is free. */
export function suggestTimes(date, params) {
  const { openTime, closeTime } = db.settings;
  const suggestions = [];
  for (let hour = Math.ceil(toMinutes(openTime) / 60); hour * 60 < toMinutes(closeTime) && suggestions.length < 3; hour += 1) {
    const time = fromMinutes(hour * 60);
    const milestones = buildMilestones({ ...params, time });
    if (clashReasons(date, milestones).length === 0) suggestions.push({ time, text: suggestionText(milestones) });
  }
  return suggestions;
}

/** Field messages for date, time, package, people and room (clash check and proposal). */
export function scheduleFieldErrors(body) {
  const fields = {};
  if (!isDate(body.date)) fields.date = MSG_DATE;
  if (!isTime(body.time)) fields.time = MSG_TIME;
  let pkg = null;
  if (isBlank(body.packageId)) fields.packageId = 'Vui lòng chọn gói chụp.';
  else if (!(pkg = packageById(body.packageId))) fields.packageId = 'Gói chụp không có trong danh mục.';
  if (isBlank(body.makeupArtistId)) {
    if (pkg?.includesMakeup) fields.makeupArtistId = 'Gói này có makeup, vui lòng chọn chuyên viên makeup.';
  } else if (!staffWithSkill(body.makeupArtistId, 'makeup')) {
    fields.makeupArtistId = 'Người này không phải chuyên viên makeup.';
  }
  if (isBlank(body.photographerId)) fields.photographerId = 'Vui lòng chọn nhiếp ảnh gia.';
  else if (!staffWithSkill(body.photographerId, 'photographer')) fields.photographerId = 'Người này không phải nhiếp ảnh gia.';
  if (isBlank(body.roomId)) fields.roomId = 'Vui lòng chọn phòng chụp.';
  else if (!roomById(body.roomId)) fields.roomId = 'Phòng chụp không tồn tại.';
  return fields;
}
