import { isMissing } from './auth.js';
import { isCalendarDate, isTime, refuseInvalid } from './messages.js';
import { INVALID_DATE, readDay } from './resources.js';

// The one place that decides whether a time is free (docs/api/04-schedule.md).
//
// Everything is counted in whole minutes from 00:00 of the day asked for. A time
// on the day before is negative and one on the day after is above 1440, so both
// are outside the opening hours. Only the shown clock time wraps around.

const MAKEUP_MINUTES = 60;
const MAKEUP_PLACE = 'Khu makeup';
const DAY_MINUTES = 24 * 60;
const SUGGESTIONS_MAX = 3;

// How a sentence names a milestone: at its start, and inside it.
const MILESTONE_WORDS = {
  makeup: { atStart: 'Makeup', inside: 'makeup' },
  shoot: { atStart: 'Chụp', inside: 'chụp' },
};

// --- Checks of the fields ----------------------------------------------------

// What a schedule may choose from. The values of the caller are compared here
// and not in the query, so no text that PostgreSQL refuses can reach it.
async function readChoices(db) {
  const {
    rows: [choices],
  } = await db.query(
    `SELECT (SELECT coalesce(json_agg(json_build_object(
                      'id', id, 'durationMinutes', duration_minutes, 'includesMakeup', includes_makeup)), '[]'::json)
               FROM gradstudio.packages) AS packages,
            (SELECT coalesce(json_agg(json_build_object('id', id, 'name', name, 'skill', skill)), '[]'::json)
               FROM gradstudio.users WHERE role = 'staff') AS staff,
            (SELECT coalesce(json_agg(json_build_object('id', id, 'name', name)), '[]'::json)
               FROM gradstudio.rooms) AS rooms`,
  );
  return choices;
}

function checkChoice(value, choice, { missing, unknown }) {
  if (isMissing(value)) {
    return missing;
  }
  return choice ? undefined : unknown;
}

// Whether an artist is needed is only known with a valid package. For a package
// without make-up, a blank text is not an artist left out: it names nobody.
function checkArtist(value, artist, chosenPackage) {
  if (isMissing(value) && (!chosenPackage || chosenPackage.includesMakeup)) {
    return chosenPackage && 'Gói này có makeup, vui lòng chọn chuyên viên makeup.';
  }
  return value === undefined || value === null || artist ? undefined : 'Người này không phải chuyên viên makeup.';
}

// Checks the six fields that plan a shoot. Returns the message of each field,
// undefined for a valid one, and the plan, which is complete only without any
// message. The caller may add the messages of its own fields.
export async function readPlan(db, body) {
  const { date, time, packageId, makeupArtistId, photographerId, roomId } = body;
  const { packages, staff, rooms } = await readChoices(db);
  const findStaff = (id, skill) => staff.find((person) => person.id === id && person.skill === skill);
  const chosenPackage = packages.find(({ id }) => id === packageId);
  const makeupArtist = findStaff(makeupArtistId, 'makeup');
  const photographer = findStaff(photographerId, 'photographer');
  const room = rooms.find(({ id }) => id === roomId);
  return {
    errors: {
      date: isCalendarDate(date) ? undefined : INVALID_DATE,
      time: isTime(time) ? undefined : 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).',
      packageId: checkChoice(packageId, chosenPackage, {
        missing: 'Vui lòng chọn gói chụp.',
        unknown: 'Gói chụp không có trong danh mục.',
      }),
      makeupArtistId: checkArtist(makeupArtistId, makeupArtist, chosenPackage),
      photographerId: checkChoice(photographerId, photographer, {
        missing: 'Vui lòng chọn nhiếp ảnh gia.',
        unknown: 'Người này không phải nhiếp ảnh gia.',
      }),
      roomId: checkChoice(roomId, room, {
        missing: 'Vui lòng chọn phòng chụp.',
        unknown: 'Phòng chụp không tồn tại.',
      }),
    },
    plan: { date, time, packageId, durationMinutes: chosenPackage?.durationMinutes, makeupArtist, photographer, room },
  };
}

// --- Times -------------------------------------------------------------------

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function toClock(minutes) {
  const ofDay = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return [Math.floor(ofDay / 60), ofDay % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

function showPeriod({ start, end }) {
  return `${toClock(start)}–${toClock(end)}`;
}

function toPeriod({ from, to }) {
  return { start: toMinutes(from), end: toMinutes(to) };
}

// Periods that only touch do not overlap.
function overlaps(a, b) {
  return a.start < b.end && b.start < a.end;
}

// Joins busy times that touch or overlap, and keeps every free gap. They come
// earliest first.
function joinPeriods(periods) {
  const joined = [];
  for (const { start, end } of periods) {
    const last = joined.at(-1);
    if (last && start <= last.end) {
      last.end = Math.max(last.end, end);
    } else {
      joined.push({ start, end });
    }
  }
  return joined;
}

// --- The clash check ---------------------------------------------------------

// The make-up, when there is an artist, and the shoot that starts at the minute.
function planMilestones({ durationMinutes, makeupArtist, photographer, room }, start) {
  const shoot = { kind: 'shoot', start, end: start + durationMinutes, person: photographer, room, place: room.name };
  return makeupArtist
    ? [
        {
          kind: 'makeup',
          start: start - MAKEUP_MINUTES,
          end: start,
          person: makeupArtist,
          room: null,
          place: MAKEUP_PLACE,
        },
        shoot,
      ]
    : [shoot];
}

// A milestone as the API shows it and as it is stored with a proposal.
function showMilestone({ kind, start, end, person, room, place }) {
  return {
    kind,
    from: toClock(start),
    to: toClock(end),
    staffId: person.id,
    staffName: person.name,
    roomId: room?.id ?? null,
    place,
  };
}

// One sentence for each busy time the milestone runs into.
function findBusyReasons(resource, resources, milestone) {
  const { busy } = resources.find(({ id }) => id === resource.id);
  return joinPeriods(busy.map(toPeriod))
    .filter((period) => overlaps(period, milestone))
    .map(
      (period) =>
        `${resource.name} bận ${showPeriod(period)}, trùng giờ ${
          MILESTONE_WORDS[milestone.kind].inside
        } ${showPeriod(milestone)}.`,
    );
}

// Why the milestones clash on the day, in the order of the contract: milestone,
// then person, room, break and opening hours. Empty when the time is free.
function findReasons(milestones, day) {
  const hours = { start: toMinutes(day.openTime), end: toMinutes(day.closeTime) };
  return milestones.flatMap((milestone) => {
    const { kind, start, end, person, room } = milestone;
    const subject = `${MILESTONE_WORDS[kind].atStart} ${showPeriod(milestone)}`;
    const isOpen = start >= hours.start && end <= hours.end;
    return [
      ...findBusyReasons(person, day.staff, milestone),
      ...(room ? findBusyReasons(room, day.rooms, milestone) : []),
      ...day.breaks
        .filter((pause) => overlaps(toPeriod(pause), milestone))
        .map((pause) => `${subject} trùng giờ ${pause.label.toLowerCase()} ${pause.from}–${pause.to}.`),
      ...(isOpen ? [] : [`${subject} nằm ngoài giờ mở cửa ${day.openTime}–${day.closeTime}.`]),
    ];
  });
}

function describeOffer(milestones) {
  const parts = milestones.map((milestone, index) => {
    const { atStart, inside } = MILESTONE_WORDS[milestone.kind];
    const place = milestone.room ? ` tại ${milestone.place}` : '';
    return `${index === 0 ? atStart : inside} ${showPeriod(milestone)} với ${milestone.person.name}${place}`;
  });
  return `${parts.join(', ')}.`;
}

// Whether the plan is free on the day that readDay gave for its date.
export function checkPlan(plan, day) {
  const milestones = planMilestones(plan, toMinutes(plan.time));
  return { milestones: milestones.map(showMilestone), reasons: findReasons(milestones, day) };
}

// The first free starts of the day on a whole hour, with the same people, room
// and package.
export function suggestTimes(plan, day) {
  const suggestions = [];
  const firstHour = Math.ceil(toMinutes(day.openTime) / 60) * 60;
  for (let start = firstHour; start < toMinutes(day.closeTime) && suggestions.length < SUGGESTIONS_MAX; start += 60) {
    const milestones = planMilestones(plan, start);
    if (findReasons(milestones, day).length === 0) {
      suggestions.push({ time: toClock(start), text: describeOffer(milestones) });
    }
  }
  return suggestions;
}

// POST /api/schedule/check. It only reads: a clash is a normal answer.
export function createCheckSchedule({ pool }) {
  return async (req, res) => {
    const { errors, plan } = await readPlan(pool, req.body);
    refuseInvalid(errors);
    const day = await readDay(pool, plan.date);
    const { milestones, reasons } = checkPlan(plan, day);
    const clash = reasons.length > 0;
    res.json({
      date: plan.date,
      time: plan.time,
      clash,
      milestones,
      reasons,
      suggestions: clash ? suggestTimes(plan, day) : [],
    });
  };
}
