import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminSchedulePanel from '../components/AdminSchedulePanel.jsx';
import BookingCreatePanel from '../components/BookingCreatePanel.jsx';
import ChatMessage from '../components/ChatMessage.jsx';
import ChatMessageForm from '../components/ChatMessageForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import OutdatedNotice from '../components/OutdatedNotice.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { statusClass } from '../utils/format.js';
import '../styles/customer-chat.css';
import '../styles/admin.css';

// G4–G6 for the Admin: one conversation (messages and reply), the resource calendar,
// the clash check and the proposal (G5), and Tạo booking once the customer agreed (G6).
// Requests: GET /api/conversations/:id, GET /api/catalog; the panels load the rest.
function AdminConversationPage() {
  const { id } = useParams();
  const conversation = useApiData(`/api/conversations/${encodeURIComponent(id)}`, { keepData: true });
  const catalog = useApiData('/api/catalog');
  const [refusal, setRefusal] = useState(null);
  const customerName = conversation.data?.customerName;
  usePageTitle(customerName ? `Trò chuyện với ${customerName}` : 'Cuộc trò chuyện');

  // One Thử lại loads again every part that failed, without a page reload.
  const handleRetry = () => {
    if (conversation.error) {
      conversation.retry();
    }
    if (catalog.error) {
      catalog.retry();
    }
  };

  const handleOutdated = (error) => {
    setRefusal(error);
    conversation.retry();
  };

  const handleConversationChange = (next) => {
    setRefusal(null);
    conversation.setData(next);
  };

  const handleBookingCreated = (booking) => {
    setRefusal(null);
    conversation.setData({ ...conversation.data, bookingId: booking.id });
  };

  let content;
  if ((conversation.isLoading && !conversation.data) || catalog.isLoading) {
    content = <LoadingState message='Đang tải cuộc trò chuyện…' />;
  } else if (conversation.error || catalog.error) {
    content = <ErrorState error={conversation.error ?? catalog.error} onRetry={handleRetry} />;
  } else {
    const { data } = conversation;
    content = (
      <div className='admin-conversation-layout'>
        <section aria-labelledby='messages-title' className='admin-section admin-chat'>
          <header className='chat-panel-header'>
            <span aria-hidden='true' className='avatar'>
              {data.customerName.slice(0, 1)}
            </span>
            <div className='chat-panel-heading'>
              <h2 id='messages-title'>Tin nhắn</h2>
              <p className='chat-panel-topic'>Chủ đề: {data.topic}</p>
            </div>
            <p className='chat-panel-status'>
              Trạng thái: <span className={`status-chip ${statusClass(data.status)}`}>{data.status}</span>
            </p>
          </header>
          {data.messages.length === 0 ? (
            <EmptyState message='Chưa có tin nhắn nào trong cuộc trò chuyện.' />
          ) : (
            <ol aria-label='Tin nhắn, cũ nhất trước' className='chat-message-list'>
              {data.messages.map((message) => (
                <ChatMessage key={message.id} message={message} viewerRole='admin' />
              ))}
            </ol>
          )}
          <ChatMessageForm
            conversationId={data.id}
            label={`Trả lời ${data.customerName}`}
            onSent={handleConversationChange}
            submitLabel='Gửi trả lời'
            title='Trả lời khách'
          />
        </section>

        <AdminSchedulePanel
          key={data.id}
          catalog={catalog.data}
          conversation={data}
          onConversationChange={handleConversationChange}
          onOutdated={handleOutdated}
        />

        <BookingCreatePanel
          key={data.id}
          catalog={catalog.data}
          conversation={data}
          onCreated={handleBookingCreated}
          onOutdated={handleOutdated}
        />
      </div>
    );
  }

  return (
    <div className='admin-page'>
      <header className='admin-page-header'>
        <p className='eyebrow'>Admin · Cuộc trò chuyện {id}</p>
        <h1>{customerName ? `Trò chuyện với ${customerName}` : 'Cuộc trò chuyện'}</h1>
        <p>
          <Link className='nav-link' to='/admin/conversations'>
            Về danh sách cuộc trò chuyện
          </Link>
        </p>
      </header>
      <OutdatedNotice refusal={refusal} />
      {content}
    </div>
  );
}

export default AdminConversationPage;
