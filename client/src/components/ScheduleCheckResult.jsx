import { describeMilestone, formatDate } from '../utils/format.js';
import EmptyState from './EmptyState.jsx';

// The answer of POST /api/schedule/check, in words (G5): clash or not, every reason sentence,
// the milestones and the suggested free times. While a proposal can be sent, a suggested time
// (or a free checked time) can fill the proposal form.
function ScheduleCheckResult({ result, canPropose, onUseTime }) {
  return (
    <div className={`check-result${result.clash ? ' check-result-clash' : ' check-result-free'}`}>
      <h4>
        Kết quả: {result.time} ngày <time dateTime={result.date}>{formatDate(result.date)}</time>
        {' · '}
        {result.clash ? 'Trùng lịch' : 'Không trùng lịch'}
      </h4>
      <p className='check-verdict'>
        <span aria-hidden='true' className='check-icon'>
          {result.clash ? '!' : '✓'}
        </span>
        {result.clash
          ? `Không thể đề xuất ${result.time}: giờ này trùng lịch.`
          : `Giờ ${result.time} còn trống: có thể đề xuất giờ này cho khách.`}
      </p>

      <p className='check-label'>Các mốc của giờ này</p>
      {result.milestones.length === 0 ? (
        <EmptyState message='Kết quả không có mốc thời gian nào.' />
      ) : (
        <ul className='check-list'>
          {result.milestones.map((milestone) => (
            <li key={`${milestone.kind}-${milestone.from}`}>{describeMilestone(milestone)}.</li>
          ))}
        </ul>
      )}

      {result.clash && (
        <>
          <p className='check-label'>Lý do trùng lịch</p>
          {result.reasons.length === 0 ? (
            <EmptyState message='Kết quả không ghi lý do trùng lịch.' />
          ) : (
            <ul className='check-list check-reasons'>
              {result.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}

          <p className='check-label'>Giờ còn trống trong ngày (cùng gói, nhân viên và phòng)</p>
          {result.suggestions.length === 0 ? (
            <EmptyState message='Không còn giờ trống nào trong ngày với cùng gói, nhân viên và phòng.' />
          ) : (
            <ul className='check-suggestions'>
              {result.suggestions.map((suggestion) => (
                <li key={suggestion.time}>
                  <p>
                    <strong className='time-value'>{suggestion.time}</strong>: {suggestion.text}
                  </p>
                  {canPropose && (
                    <button
                      className='button button-secondary'
                      onClick={() => onUseTime(suggestion.time, suggestion.text)}
                      type='button'
                    >
                      Dùng {suggestion.time} cho đề xuất
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {!result.clash && canPropose && (
        <button className='button button-secondary' onClick={() => onUseTime(result.time, null)} type='button'>
          Dùng {result.time} cho đề xuất
        </button>
      )}
    </div>
  );
}

export default ScheduleCheckResult;
