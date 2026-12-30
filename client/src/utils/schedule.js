// Shared helpers for the Admin's schedule forms (G5, G6): times, dates and the limits and
// messages of POST /api/schedule/check and POST /api/conversations/:id/proposals
// (docs/api/04-schedule.md, docs/api/03-conversations.md).
import { countCharacters } from './format.js';

export const TIME_PATTERN = /^([01]\d|2[0-3]):(00|30)$/;
const TEXT_MAX = 1000;

export const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** True for a real calendar date written YYYY-MM-DD. */
export function isRealDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!match) {
    return false;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const value = new Date(Date.UTC(year, month - 1, day));
  return value.getUTCFullYear() === year && value.getUTCMonth() === month - 1 && value.getUTCDate() === day;
}

/**
 * Start times on the half hour from the opening time to before the closing time
 * (from GET /api/resources), plus the value already chosen when it lies outside them.
 */
export function buildTimeOptions(openTime, closeTime, currentTime) {
  const options = [];
  if (TIME_PATTERN.test(openTime ?? '') && TIME_PATTERN.test(closeTime ?? '')) {
    for (let minutes = toMinutes(openTime); minutes < toMinutes(closeTime); minutes += 30) {
      options.push(toTime(minutes));
    }
  }
  if (TIME_PATTERN.test(currentTime ?? '') && !options.includes(currentTime)) {
    options.push(currentTime);
    options.sort();
  }
  return options;
}

/** Every package of the catalogue, in catalogue order. */
export function listPackages(catalog) {
  return catalog?.services?.flatMap((service) => service.packages) ?? [];
}

// The extra that sells make-up with a package that does not include it.
export const MAKEUP_EXTRA = 'ex-makeup';

export const EMPTY_SCHEDULE = {
  date: '',
  time: '',
  packageId: '',
  makeupArtistId: '',
  photographerId: '',
  roomId: '',
};

export const SCHEDULE_FIELDS = ['date', 'time', 'packageId', 'makeupArtistId', 'photographerId', 'roomId'];

/** Client-side check with the contract's messages; the API checks the same fields again. */
export function validateSchedule(values, packages) {
  const errors = {};
  if (!isRealDate(values.date)) {
    errors.date = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';
  }
  if (!TIME_PATTERN.test(values.time)) {
    errors.time = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';
  }
  const chosenPackage = packages.find((item) => item.id === values.packageId);
  if (values.packageId === '') {
    errors.packageId = 'Vui lòng chọn gói chụp.';
  } else if (!chosenPackage) {
    errors.packageId = 'Gói chụp không có trong danh mục.';
  }
  if (chosenPackage?.includesMakeup && values.makeupArtistId === '') {
    errors.makeupArtistId = 'Gói này có makeup, vui lòng chọn chuyên viên makeup.';
  }
  if (values.photographerId === '') {
    errors.photographerId = 'Vui lòng chọn nhiếp ảnh gia.';
  }
  if (values.roomId === '') {
    errors.roomId = 'Vui lòng chọn phòng chụp.';
  }
  return errors;
}

/** The people and rooms of GET /api/resources the schedule selects offer; empty lists until a day is loaded. */
export function splitResources(resources) {
  const staff = resources?.staff ?? [];
  return {
    makeupArtistId: staff.filter((person) => person.skill === 'makeup'),
    photographerId: staff.filter((person) => person.skill === 'photographer'),
    roomId: resources?.rooms ?? [],
  };
}

/**
 * A field whose list is empty shows a message instead of its select, so an error on it would be
 * tied to no control. Those errors are dropped and the date field gets one message instead
 * (dateNote: how to load the lists), so every message is tied to a control on the page.
 */
export function tieResourceErrors(errors, resources, dateNote) {
  const lists = splitResources(resources);
  const untied = Object.keys(lists).filter((field) => errors[field] && lists[field].length === 0);
  if (untied.length === 0) {
    return errors;
  }
  const tied = { ...errors, date: dateNote ?? 'Ngày này chưa có đủ nhân viên và phòng; hãy chọn ngày khác.' };
  untied.forEach((field) => {
    delete tied[field];
  });
  return tied;
}

export function validateProposalText(text) {
  return countCharacters(text.trim()) > TEXT_MAX ? 'Tin nhắn tối đa 1000 ký tự.' : null;
}

/** The body both schedule endpoints take. */
export function toScheduleBody(values) {
  return {
    date: values.date,
    time: values.time,
    packageId: values.packageId,
    makeupArtistId: values.makeupArtistId || null,
    photographerId: values.photographerId,
    roomId: values.roomId,
  };
}

/** Two periods overlap when one starts before the other ends (touching ends do not). */
export function overlaps(first, second) {
  return toMinutes(first.from) < toMinutes(second.to) && toMinutes(second.from) < toMinutes(first.to);
}

/** The newest booking request and the newest proposal in a conversation's messages. */
export function findLatest(messages) {
  let request = null;
  let proposal = null;
  messages.forEach((message) => {
    if (message.kind === 'request' && message.request) {
      request = message.request;
    }
    if (message.kind === 'proposal' && message.proposal) {
      proposal = message.proposal;
    }
  });
  return { request, proposal };
}
