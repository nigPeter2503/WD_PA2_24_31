import { useRef, useState } from 'react';
import useApiData from '../hooks/useApiData.js';
import { describeMilestone, formatDate } from '../utils/format.js';
import { EMPTY_SCHEDULE, findLatest, listPackages, MAKEUP_EXTRA } from '../utils/schedule.js';
import EmptyState from './EmptyState.jsx';
import ProposalForm from './ProposalForm.jsx';
import ResourceCalendar from './ResourceCalendar.jsx';
import ScheduleCheckForm from './ScheduleCheckForm.jsx';

// G5 on the Admin's conversation screen: the resource calendar for the requested day
// (GET /api/resources?date=…), the clash check and the proposal form.
// catalog: the GET /api/catalog answer (packages). onConversationChange: the proposal's answer.
// onOutdated: the conversation has changed elsewhere and is read again.
function AdminSchedulePanel({ conversation, catalog, onConversationChange, onOutdated }) {
  const { request, proposal: latestProposal } = findLatest(conversation.messages);
  const packages = listPackages(catalog);
  const requestedPackage = request ? packages.find((item) => item.shootType === request.shootType) : null;
  const initialSchedule = {
    ...EMPTY_SCHEDULE,
    date: request?.date ?? latestProposal?.date ?? '',
    time: request?.time ?? '',
    packageId: requestedPackage?.id ?? latestProposal?.packageId ?? '',
  };

  const proposalTitleRef = useRef(null);
  const [calendarDate, setCalendarDate] = useState(initialSchedule.date);
  const [checkResult, setCheckResult] = useState(null);
  const [proposalValues, setProposalValues] = useState({ ...initialSchedule, text: '' });
  const resources = useApiData(calendarDate ? `/api/resources?date=${encodeURIComponent(calendarDate)}` : null);

  const isWaiting = latestProposal?.status === 'Chờ trả lời';
  const isClosed =
    Boolean(conversation.agreedProposalId) ||
    conversation.status === 'Đã chốt lịch' ||
    conversation.status === 'Hoàn thành';
  const canPropose = !isWaiting && !isClosed;

  let resourcesNote = null;
  if (!calendarDate) {
    resourcesNote = 'Chọn ngày ở lịch nhân viên và phòng để tải danh sách.';
  } else if (resources.isLoading) {
    resourcesNote = 'Đang tải danh sách nhân viên và phòng…';
  } else if (resources.error) {
    resourcesNote = 'Chưa tải được danh sách nhân viên và phòng; bấm Thử lại ở lịch phía trên.';
  }

  const handleChecked = (result) => {
    setCheckResult(result);
    setCalendarDate(result.date);
  };

  const handleUseTime = (values, suggestionText) => {
    setProposalValues((current) => ({
      ...values,
      text: current.text.trim() === '' && suggestionText ? `Studio đề xuất: ${suggestionText}` : current.text,
    }));
    proposalTitleRef.current?.focus();
  };

  const handleProposed = (nextConversation) => {
    setProposalValues((current) => ({ ...current, text: '' }));
    onConversationChange(nextConversation);
  };

  let proposalContent;
  if (isClosed) {
    proposalContent = (
      <section aria-labelledby='proposal-title' className='admin-card'>
        <h3 id='proposal-title'>Đề xuất giờ cho khách</h3>
        <p>
          Khách đã chốt lịch nên không gửi đề xuất mới. Giờ đã chốt được đổi trên booking. Nếu booking đã hủy hoặc hoàn
          thành, khách mở cuộc trò chuyện mới khi gửi yêu cầu đặt lịch tiếp theo.
        </p>
      </section>
    );
  } else if (isWaiting) {
    proposalContent = (
      <section aria-labelledby='proposal-title' className='admin-card'>
        <h3 id='proposal-title'>Đề xuất giờ cho khách</h3>
        <p role='status'>
          Đề xuất {latestProposal.packageName} ngày {formatDate(latestProposal.date)} đang chờ khách trả lời. Khi khách
          từ chối, bạn có thể đề xuất giờ khác.
        </p>
        {latestProposal.milestones.length === 0 ? (
          <EmptyState message='Đề xuất này chưa có mốc thời gian.' />
        ) : (
          <ul className='check-list'>
            {latestProposal.milestones.map((milestone) => (
              <li key={`${milestone.kind}-${milestone.from}`}>{describeMilestone(milestone)}.</li>
            ))}
          </ul>
        )}
      </section>
    );
  } else {
    proposalContent = (
      <ProposalForm
        conversationId={conversation.id}
        onOutdated={onOutdated}
        onProposed={handleProposed}
        onValuesChange={setProposalValues}
        packages={packages}
        resources={resources.data}
        resourcesNote={resourcesNote}
        titleRef={proposalTitleRef}
        values={proposalValues}
        wantsMakeup={Boolean(request?.extras.some(({ id }) => id === MAKEUP_EXTRA))}
      />
    );
  }

  return (
    <section aria-labelledby='schedule-title' className='admin-section admin-schedule'>
      <h2 id='schedule-title'>Lịch và đề xuất giờ</h2>
      {request ? (
        <p className='form-note'>
          Khách yêu cầu: {request.shootType}, ngày {formatDate(request.date)}, bắt đầu chụp {request.time}
          {request.extras.length > 0 ? `, kèm ${request.extras.map((extra) => extra.name).join(', ')}` : ''}.
        </p>
      ) : (
        <p className='form-note'>Khách chưa gửi yêu cầu đặt lịch trong cuộc trò chuyện này.</p>
      )}
      <ResourceCalendar
        checkResult={checkResult}
        date={calendarDate}
        key={calendarDate}
        onDateChange={setCalendarDate}
        resources={resources}
      />
      <ScheduleCheckForm
        canPropose={canPropose}
        date={calendarDate}
        initialValues={initialSchedule}
        onChecked={handleChecked}
        onDateChange={setCalendarDate}
        onUseTime={handleUseTime}
        packages={packages}
        resources={resources.data}
        resourcesNote={resourcesNote}
      />
      {proposalContent}
    </section>
  );
}

export default AdminSchedulePanel;
