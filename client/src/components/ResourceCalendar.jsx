import { useState } from 'react';
import { formatDate } from '../utils/format.js';
import { isRealDate } from '../utils/schedule.js';
import EmptyState from './EmptyState.jsx';
import ErrorState from './ErrorState.jsx';
import LoadingState from './LoadingState.jsx';
import ResourceDay from './ResourceDay.jsx';

const skillNames = { makeup: 'Chuyên viên makeup', photographer: 'Nhiếp ảnh gia' };

// The resource calendar (G5): each person's and each room's busy times for one day,
// from GET /api/resources?date=… (loaded by the parent, passed in as `resources`).
// checkResult: the last clash check, so the busy times it clashes with say so in words.
function ResourceCalendar({ date, onDateChange, resources, checkResult }) {
  const [dateValue, setDateValue] = useState(date);
  const [dateError, setDateError] = useState('');

  const handleDateChange = (event) => {
    setDateValue(event.target.value);
    setDateError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isRealDate(dateValue)) {
      setDateError('Ngày không hợp lệ (dạng YYYY-MM-DD).');
      return;
    }
    onDateChange(dateValue);
  };

  const checkFor = (predicate) =>
    checkResult && checkResult.date === date ? checkResult.milestones.filter(predicate) : [];

  let content;
  if (!date) {
    content = (
      <EmptyState message='Cuộc trò chuyện chưa có yêu cầu đặt lịch. Chọn một ngày để xem lịch nhân viên và phòng.' />
    );
  } else if (resources.isLoading) {
    content = <LoadingState message={`Đang tải lịch ngày ${formatDate(date)}…`} />;
  } else if (resources.error) {
    content = <ErrorState error={resources.error} onRetry={resources.retry} />;
  } else {
    const { data } = resources;
    content = (
      <>
        <p className='calendar-summary'>
          Giờ mở cửa{' '}
          <span className='time-value'>
            {data.openTime}–{data.closeTime}
          </span>
          .{' '}
          {data.breaks.length === 0
            ? 'Không có giờ nghỉ cố định.'
            : data.breaks.map((item) => `${item.label} ${item.from}–${item.to}.`).join(' ')}
        </p>
        <p className='form-note'>
          Thanh màu là hình minh họa: ô đậm là giờ bận, ô xám là giờ nghỉ. Giờ bận được ghi bằng chữ bên dưới.
        </p>

        <h4>Nhân viên</h4>
        {data.staff.length === 0 ? (
          <EmptyState message='Ngày này chưa có nhân viên nào trong lịch.' />
        ) : (
          <ul className='resource-list'>
            {data.staff.map((person) => (
              <ResourceDay
                breaks={data.breaks}
                busy={person.busy}
                checkMilestones={checkFor((milestone) => milestone.staffId === person.id)}
                closeTime={data.closeTime}
                detail={skillNames[person.skill] ?? person.skill}
                key={person.id}
                name={person.name}
                openTime={data.openTime}
              />
            ))}
          </ul>
        )}

        <h4>Phòng chụp</h4>
        {data.rooms.length === 0 ? (
          <EmptyState message='Ngày này chưa có phòng chụp nào trong lịch.' />
        ) : (
          <ul className='resource-list'>
            {data.rooms.map((room) => (
              <ResourceDay
                breaks={data.breaks}
                busy={room.busy}
                checkMilestones={checkFor((milestone) => milestone.roomId === room.id)}
                closeTime={data.closeTime}
                detail={null}
                key={room.id}
                name={room.name}
                openTime={data.openTime}
              />
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <section aria-labelledby='calendar-title' className='admin-card resource-calendar'>
      <h3 id='calendar-title'>
        Lịch nhân viên và phòng
        {date && (
          <>
            {' '}
            · ngày <time dateTime={date}>{formatDate(date)}</time>
          </>
        )}
      </h3>
      <form className='calendar-date-form' noValidate onSubmit={handleSubmit}>
        <div className='form-field'>
          <label htmlFor='calendar-date'>Xem lịch ngày</label>
          <input
            aria-describedby={dateError ? 'calendar-date-error' : undefined}
            aria-invalid={dateError ? 'true' : undefined}
            className={dateError ? 'input-error' : undefined}
            id='calendar-date'
            onChange={handleDateChange}
            type='date'
            value={dateValue}
          />
          {dateError && (
            <p className='field-error' id='calendar-date-error'>
              {dateError}
            </p>
          )}
        </div>
        <button className='button button-secondary' type='submit'>
          Xem lịch
        </button>
      </form>
      {content}
    </section>
  );
}

export default ResourceCalendar;
