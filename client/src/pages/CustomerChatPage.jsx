import { useState } from 'react';
import { Link } from 'react-router-dom';
import BookingRequestForm from '../components/BookingRequestForm.jsx';
import ChatMessage from '../components/ChatMessage.jsx';
import ChatMessageForm from '../components/ChatMessageForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { statusClass } from '../utils/format.js';
import '../styles/customer-chat.css';

// G3: the customer's own conversation, a chat message form and a booking request form.
// G6: Đồng ý or Từ chối on a waiting proposal (POST /api/proposals/:id/answer).
// Requests: GET /api/conversations, then GET /api/conversations/:id; GET /api/catalog for the form.
function CustomerChatPage() {
  usePageTitle('Chat với studio');
  const conversations = useApiData('/api/conversations');
  const conversationId = conversations.data?.[0]?.id ?? null;
  const conversation = useApiData(conversationId ? `/api/conversations/${encodeURIComponent(conversationId)}` : null);
  const catalog = useApiData('/api/catalog');
  const [answerMessage, setAnswerMessage] = useState('');

  const handleAnswered = (nextConversation, answer) => {
    conversation.setData(nextConversation);
    setAnswerMessage(answer === 'agree'
      ? 'Bạn đã đồng ý giờ đề xuất. Studio sẽ tạo booking; lịch chỉ được giữ sau khi bạn đặt cọc 30% thành công.'
      : 'Bạn đã từ chối giờ đề xuất. Studio sẽ đề xuất giờ khác trong cuộc trò chuyện.');
  };

  // The screen's Thử lại loads again every part that failed, without a page reload.
  const handleRetry = () => {
    if (conversations.error) {
      conversations.retry();
    }
    if (conversation.error) {
      conversation.retry();
    }
    if (catalog.error) {
      catalog.retry();
    }
  };

  let content;
  if (conversations.isLoading) {
    content = <LoadingState message='Đang tải cuộc trò chuyện…' />;
  } else if (conversations.error) {
    content = <ErrorState error={conversations.error} onRetry={handleRetry} />;
  } else if (!conversationId) {
    content = <EmptyState message='Bạn chưa có cuộc trò chuyện nào với studio.' />;
  } else if (conversation.isLoading) {
    content = <LoadingState message='Đang tải tin nhắn…' />;
  } else if (conversation.error) {
    content = <ErrorState error={conversation.error} onRetry={handleRetry} />;
  } else {
    const { data } = conversation;
    let requestContent;
    if (catalog.isLoading) {
      requestContent = <LoadingState message='Đang tải loại buổi chụp và dịch vụ thêm…' />;
    } else if (catalog.error) {
      requestContent = <ErrorState error={catalog.error} onRetry={catalog.retry} />;
    } else {
      requestContent = <BookingRequestForm catalog={catalog.data} conversationId={data.id} onSent={conversation.setData} />;
    }

    content = (
      <div className='chat-layout'>
        <section aria-labelledby='conversation-title' className='chat-panel'>
          <header className='chat-panel-header'>
            <span aria-hidden='true' className='avatar'>G</span>
            <div className='chat-panel-heading'>
              <h2 id='conversation-title'>Cuộc trò chuyện với GradStudio</h2>
              <p className='chat-panel-topic'>Chủ đề: {data.topic}</p>
            </div>
            <p className='chat-panel-status'>
              Trạng thái: <span className={`status-chip ${statusClass(data.status)}`}>{data.status}</span>
            </p>
          </header>
          {data.bookingId && (
            <p>
              <Link className='nav-link' to={`/customer/bookings/${encodeURIComponent(data.bookingId)}`}>
                Xem booking {data.bookingId}
              </Link>
            </p>
          )}
          {data.messages.length === 0 ? (
            <EmptyState message='Chưa có tin nhắn nào trong cuộc trò chuyện.' />
          ) : (
            <ol aria-label='Tin nhắn, cũ nhất trước' className='chat-message-list'>
              {data.messages.map((message) => (
                <ChatMessage key={message.id} message={message} onAnswered={handleAnswered} viewerRole='customer' />
              ))}
            </ol>
          )}
          <p className='request-sent' role='status'>{answerMessage}</p>
          <ChatMessageForm conversationId={data.id} onSent={conversation.setData} />
        </section>

        <section aria-labelledby='request-title' className='request-panel'>
          <h2 id='request-title'>Gửi yêu cầu đặt lịch</h2>
          <p className='form-note'>
            Studio kiểm tra lịch của nhân viên và phòng chụp rồi đề xuất giờ trong cuộc trò chuyện.
            Lịch chỉ được giữ sau khi bạn đặt cọc 30% thành công.
          </p>
          {requestContent}
        </section>
      </div>
    );
  }

  return (
    <div className='customer-chat-page'>
      <header className='customer-chat-header'>
        <p className='eyebrow'>Khách hàng</p>
        <h1>Chat với studio</h1>
        <p className='page-lead'>Nhắn tin cho GradStudio hoặc gửi yêu cầu đặt lịch. Mọi trao đổi nằm trong một cuộc trò chuyện.</p>
        <p><Link className='nav-link' to='/customer'>Về Tài khoản khách hàng</Link></p>
      </header>
      {content}
    </div>
  );
}

export default CustomerChatPage;
