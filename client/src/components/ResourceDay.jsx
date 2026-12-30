import { overlaps, toMinutes } from '../utils/schedule.js';

const milestoneWords = { makeup: 'makeup', shoot: 'chụp' };

// One person's or one room's day on the resource calendar (G5). The bar is a picture only;
// every busy time is written out below it, so nothing depends on colour or on the bar's width.
// checkMilestones: the milestones of the last clash check that use this person or room.
function ResourceDay({ name, detail, busy, breaks, openTime, closeTime, checkMilestones }) {
  const start = toMinutes(openTime);
  const end = toMinutes(closeTime);
  const slots = Math.max(1, Math.round((end - start) / 30));
  const column = (time) => Math.min(slots + 1, Math.max(1, Math.round((toMinutes(time) - start) / 30) + 1));
  const segments = [
    ...breaks.map((item) => ({ ...item, key: `break-${item.from}`, kind: 'break' })),
    ...busy.map((item) => ({ ...item, key: `busy-${item.from}-${item.to}`, kind: 'busy' })),
  ].filter((item) => column(item.to) > column(item.from));

  return (
    <li className='resource-day'>
      <p className='resource-day-name'>
        <strong>{name}</strong>
        {detail && <span> · {detail}</span>}
      </p>
      <div aria-hidden='true' className='resource-bar' style={{ '--slots': slots }}>
        {segments.map((item) => (
          <span
            className={`resource-bar-segment resource-bar-${item.kind}`}
            key={item.key}
            style={{ gridColumn: `${column(item.from)} / ${column(item.to)}` }}
          />
        ))}
      </div>
      <p aria-hidden='true' className='resource-bar-scale'>
        <span>{openTime}</span>
        <span>{closeTime}</span>
      </p>
      {busy.length === 0 ? (
        <p className='resource-free'>
          Trống cả ngày trong giờ mở cửa {openTime}–{closeTime}.
        </p>
      ) : (
        <ul className='resource-busy-list'>
          {busy.map((item) => {
            const clashes = checkMilestones.filter((milestone) => overlaps(item, milestone));
            return (
              <li className={clashes.length > 0 ? 'resource-busy-clash' : undefined} key={`${item.from}-${item.to}`}>
                <span className='time-value'>
                  Bận {item.from}–{item.to}
                </span>
                {' · '}
                {item.label}
                {item.bookingId && ` (${item.bookingId})`}
                {clashes.map((milestone) => (
                  <strong className='clash-text' key={milestone.kind}>
                    {' '}
                    Trùng giờ {milestoneWords[milestone.kind] ?? milestone.kind} {milestone.from}–{milestone.to} đang
                    kiểm tra.
                  </strong>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

export default ResourceDay;
