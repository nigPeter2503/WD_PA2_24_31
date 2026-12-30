import { formatDate } from '../utils/format.js';
import EmptyState from './EmptyState.jsx';

const milestoneNames = { makeup: 'Makeup', shoot: 'Chụp ảnh' };

function CustomerBookingSchedule({ date, milestones }) {
  return (
    <section className='card customer-booking-stack' aria-labelledby='customer-booking-schedule-title'>
      <h2 id='customer-booking-schedule-title'>Giờ đã thống nhất</h2>
      <p>
        <time dateTime={date}>{formatDate(date)}</time>
      </p>
      {milestones.length === 0 ? (
        <EmptyState message='Booking này chưa có mốc thời gian.' />
      ) : (
        <ol className='customer-booking-timeline'>
          {milestones.map(({ kind, from, to, staffId, staffName, place }) => (
            <li key={`${kind}-${staffId}-${from}`}>
              <div className='customer-booking-milestone'>
                <p className='time-value'>
                  <strong>
                    <time dateTime={from}>{from}</time>–<time dateTime={to}>{to}</time>
                  </strong>
                </p>
                <div>
                  <h3>{milestoneNames[kind] ?? kind}</h3>
                  <p>
                    {staffName} · {place}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default CustomerBookingSchedule;
