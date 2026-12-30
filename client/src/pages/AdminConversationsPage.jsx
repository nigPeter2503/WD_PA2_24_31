import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatMoment, statusClass } from '../utils/format.js';
import '../styles/admin.css';

// G4: every conversation with its customer, topic, last message and status, newest first.
// Request: GET /api/conversations.
function AdminConversationsPage() {
  usePageTitle('Cuộc trò chuyện với khách hàng');
  const conversations = useApiData('/api/conversations');

  let content;
  if (conversations.isLoading) {
    content = <LoadingState message='Đang tải danh sách cuộc trò chuyện…' />;
  } else if (conversations.error) {
    content = <ErrorState error={conversations.error} onRetry={conversations.retry} />;
  } else if (conversations.data.length === 0) {
    content = <EmptyState message='Chưa có cuộc trò chuyện nào với khách hàng.' />;
  } else {
    content = (
      <>
        <p className='admin-list-count'>{conversations.data.length} cuộc trò chuyện, tin nhắn mới nhất ở trên.</p>
        <ul className='conversation-cards'>
          {conversations.data.map((conversation) => (
            <li key={conversation.id}>
              <article className='conversation-card' aria-labelledby={`conversation-${conversation.id}`}>
                <header className='conversation-card-header'>
                  <span aria-hidden='true' className='avatar'>
                    {conversation.customerName.slice(0, 1)}
                  </span>
                  <div className='conversation-card-heading'>
                    <h2 id={`conversation-${conversation.id}`}>{conversation.customerName}</h2>
                    <p className='conversation-card-topic'>Chủ đề: {conversation.topic}</p>
                  </div>
                  <p className='conversation-card-status'>
                    Trạng thái:{' '}
                    <span className={`status-chip ${statusClass(conversation.status)}`}>{conversation.status}</span>
                  </p>
                </header>
                <p className='conversation-card-last'>
                  <span className='conversation-card-label'>Tin nhắn mới nhất</span>
                  {conversation.lastMessageAt && (
                    <time dateTime={conversation.lastMessageAt}>{formatMoment(conversation.lastMessageAt)}</time>
                  )}
                </p>
                <p className='conversation-card-text'>
                  {conversation.lastMessage ?? 'Tin nhắn mới nhất không có nội dung chữ.'}
                </p>
                {conversation.bookingId && (
                  <p className='conversation-card-booking'>Booking: {conversation.bookingId}</p>
                )}
                <Link
                  className='button button-secondary conversation-card-open'
                  to={`/admin/conversations/${encodeURIComponent(conversation.id)}`}
                >
                  Mở cuộc trò chuyện với {conversation.customerName}
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className='admin-page'>
      <header className='admin-page-header'>
        <p className='eyebrow'>Admin</p>
        <h1>Cuộc trò chuyện với khách hàng</h1>
        <p className='page-lead'>Mở một cuộc trò chuyện để trả lời, kiểm tra lịch, đề xuất giờ và tạo booking.</p>
        <p>
          <Link className='nav-link' to='/admin'>
            Về trang Admin
          </Link>
        </p>
      </header>
      {content}
    </div>
  );
}

export default AdminConversationsPage;
