import { describeMilestone, formatDate, formatMoment, statusClass } from '../utils/format.js';
import EmptyState from './EmptyState.jsx';
import ProposalAnswerForm from './ProposalAnswerForm.jsx';

// One message of a conversation (docs/api/03-conversations.md): a text, a booking request,
// a proposal with its milestones in words, or the customer's answer to a proposal.
// onAnswered (customer only): a waiting proposal shows Đồng ý and Từ chối (G6).
function ChatMessage({ message, viewerRole, onAnswered, onOutdated }) {
  const isOwn = message.senderRole === viewerRole;
  const senderLabel = message.senderRole === 'admin' ? `${message.senderName} · GradStudio` : message.senderName;
  const { request, proposal } = message;
  const canAnswer =
    Boolean(onAnswered) &&
    viewerRole === 'customer' &&
    message.kind === 'proposal' &&
    proposal?.status === 'Chờ trả lời';

  return (
    <li className={`chat-message${isOwn ? ' chat-message-own' : ''}`}>
      <article className='chat-message-bubble' aria-label={`Tin nhắn của ${senderLabel}`}>
        <p className='chat-message-meta'>
          <strong>{senderLabel}</strong>
          <time dateTime={message.sentAt}>{formatMoment(message.sentAt)}</time>
        </p>

        {message.kind === 'request' && request && (
          <div className='chat-message-block'>
            <p className='chat-message-kind'>Yêu cầu đặt lịch</p>
            <dl className='chat-message-details'>
              <div>
                <dt>Loại buổi chụp</dt>
                <dd>{request.shootType}</dd>
              </div>
              <div>
                <dt>Ngày mong muốn</dt>
                <dd>
                  <time dateTime={request.date}>{formatDate(request.date)}</time>
                </dd>
              </div>
              <div>
                <dt>Giờ bắt đầu chụp</dt>
                <dd className='time-value'>{request.time}</dd>
              </div>
              <div>
                <dt>Dịch vụ thêm</dt>
                <dd>
                  {request.extras.length === 0
                    ? 'Không chọn dịch vụ thêm'
                    : request.extras.map((extra) => extra.name).join(', ')}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {(message.kind === 'proposal' || message.kind === 'answer') && proposal && (
          <div className='chat-message-block'>
            <p className='chat-message-kind'>
              {message.kind === 'proposal' ? 'Studio đề xuất lịch' : 'Trả lời đề xuất'}{' '}
              <span className={`status-chip ${statusClass(proposal.status)}`}>{proposal.status}</span>
            </p>
            <p>
              {proposal.packageName} · ngày <time dateTime={proposal.date}>{formatDate(proposal.date)}</time>
            </p>
            {proposal.milestones.length === 0 ? (
              <EmptyState message='Đề xuất này chưa có mốc thời gian.' />
            ) : (
              <ul className='chat-milestones'>
                {proposal.milestones.map((milestone) => (
                  <li key={`${milestone.kind}-${milestone.from}`}>{describeMilestone(milestone)}.</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {message.text && (
          <p className='chat-message-text'>
            {message.kind === 'request' && <strong>Ghi chú: </strong>}
            {message.text}
          </p>
        )}

        {canAnswer && <ProposalAnswerForm onAnswered={onAnswered} onOutdated={onOutdated} proposalId={proposal.id} />}
      </article>
    </li>
  );
}

export default ChatMessage;
