import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BookingRequestForm from '../components/BookingRequestForm.jsx';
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

// G3: the customer's own conversation, a chat message form and a booking request form.
// G6: Đồng ý or Từ chối on a waiting proposal (POST /api/proposals/:id/answer).
// A conversation ends with its booking. The form then opens the next one (POST /api/conversations),
// and the earlier ones stay readable at /customer/chat/:id.
// Requests: GET /api/conversations and GET /api/bookings (which of them have ended), then
// GET /api/conversations/:id; GET /api/catalog for the form.
function CustomerChatPage() {
  usePageTitle('Chat với studio');
  const { id } = useParams();
  const navigate = useNavigate();
  const conversations = useApiData('/api/conversations');
  const bookings = useApiData('/api/bookings');
  const isListReady = Boolean(conversations.data && bookings.data);
  const endedBy = ({ bookingId }) =>
    bookings.data.find(
      (booking) => booking.id === bookingId && (booking.status === 'Đã hủy' || booking.status === 'Hoàn thành'),
    );
  const openConversation = isListReady ? conversations.data.find((item) => !endedBy(item)) : undefined;
  const conversationId = isListReady ? (id ?? openConversation?.id ?? conversations.data[0]?.id ?? null) : null;
  const conversation = useApiData(conversationId ? `/api/conversations/${encodeURIComponent(conversationId)}` : null, {
    keepData: true,
  });
  const catalog = useApiData('/api/catalog');
  const [answerMessage, setAnswerMessage] = useState('');
  const [refusal, setRefusal] = useState(null);

  // The notices belong to the conversation that was on the screen.
  const handleLeave = () => {
    setRefusal(null);
    setAnswerMessage('');
  };

  const handleOutdated = (error) => {
    setRefusal(error);
    setAnswerMessage('');
    conversation.retry();
  };

  const handleAnswered = (nextConversation, answer) => {
    setRefusal(null);
    conversation.setData(nextConversation);
    setAnswerMessage(
      answer === 'agree'
        ? 'Bạn đã đồng ý giờ đề xuất. Studio sẽ tạo booking; lịch chỉ được giữ sau khi bạn đặt cọc 30% thành công.'
        : 'Bạn đã từ chối giờ đề xuất. Studio sẽ đề xuất giờ khác trong cuộc trò chuyện.',
    );
  };

  // The request was refused because another tab has opened a conversation.
  const handleShowOpen = () => {
    conversations.retry();
    bookings.retry();
    navigate('/customer/chat');
  };

  const handleOpened = (opened) => {
    conversations.setData((list) => [opened, ...list]);
    setAnswerMessage('Đã gửi yêu cầu đặt lịch trong cuộc trò chuyện mới; studio sẽ kiểm tra lịch và đề xuất giờ.');
    navigate('/customer/chat');
  };

  // The screen's Thử lại loads again every part that failed, without a page reload.
  const handleRetry = () => {
    if (conversations.error) {
      conversations.retry();
    }
    if (bookings.error) {
      bookings.retry();
    }
    if (conversation.error) {
      conversation.retry();
    }
    if (catalog.error) {
      catalog.retry();
    }
  };

  const renderRequestForm = (props) => {
    if (catalog.isLoading) {
      return <LoadingState message='Đang tải loại buổi chụp và dịch vụ thêm…' />;
    }
    return catalog.error ? (
      <ErrorState error={catalog.error} onRetry={catalog.retry} />
    ) : (
      <BookingRequestForm catalog={catalog.data} {...props} />
    );
  };

  let content;
  if (conversations.isLoading || bookings.isLoading) {
    content = <LoadingState message='Đang tải cuộc trò chuyện…' />;
  } else if (conversations.error || bookings.error) {
    content = <ErrorState error={conversations.error ?? bookings.error} onRetry={handleRetry} />;
  } else if (!conversationId) {
    content = (
      <div className='chat-layout'>
        <EmptyState message='Bạn chưa có cuộc trò chuyện nào với studio. Gửi yêu cầu đặt lịch để bắt đầu.' />
        <section aria-labelledby='request-title' className='request-panel'>
          <h2 id='request-title'>Gửi yêu cầu đặt lịch</h2>
          {renderRequestForm({ onSent: handleOpened, onShowOpen: handleShowOpen })}
        </section>
      </div>
    );
  } else if (conversation.isLoading && !conversation.data) {
    content = <LoadingState message='Đang tải tin nhắn…' />;
  } else if (conversation.error) {
    content = <ErrorState error={conversation.error} onRetry={handleRetry} />;
  } else {
    const { data } = conversation;
    const endedBooking = endedBy(data);
    const otherConversations = conversations.data.filter((item) => item.id !== data.id);
    let requestContent;
    if (endedBooking && openConversation) {
      requestContent = (
        <>
          <p>
            Cuộc trò chuyện này đã kết thúc cùng booking {endedBooking.id} ({endedBooking.status}).
          </p>
          <div>
            <Link className='button button-primary' onClick={handleLeave} to='/customer/chat'>
              Về cuộc trò chuyện hiện tại
            </Link>
          </div>
        </>
      );
    } else {
      requestContent = (
        <>
          <p className='form-note'>
            {endedBooking &&
              `Booking ${endedBooking.id} ở trạng thái ${endedBooking.status}. Yêu cầu mới sẽ mở một cuộc trò chuyện mới; tin nhắn cũ vẫn xem lại được. `}
            Studio kiểm tra lịch của nhân viên và phòng chụp rồi đề xuất giờ trong cuộc trò chuyện. Lịch chỉ được giữ
            sau khi bạn đặt cọc 30% thành công.
          </p>
          {renderRequestForm(
            endedBooking
              ? { onSent: handleOpened, onShowOpen: handleShowOpen }
              : { conversationId: data.id, onSent: conversation.setData },
          )}
        </>
      );
    }

    content = (
      <div className='chat-layout'>
        <section aria-labelledby='conversation-title' className='chat-panel'>
          <header className='chat-panel-header'>
            <span aria-hidden='true' className='avatar'>
              G
            </span>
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
                <ChatMessage
                  key={message.id}
                  message={message}
                  onAnswered={handleAnswered}
                  onOutdated={handleOutdated}
                  viewerRole='customer'
                />
              ))}
            </ol>
          )}
          <p className='request-sent' role='status'>
            {answerMessage}
          </p>
          <ChatMessageForm conversationId={data.id} onSent={conversation.setData} />
        </section>

        <section aria-labelledby='request-title' className='request-panel'>
          <h2 id='request-title'>{endedBooking ? 'Đặt lịch mới' : 'Gửi yêu cầu đặt lịch'}</h2>
          {requestContent}
          {otherConversations.length > 0 && (
            <nav aria-labelledby='other-conversations-title'>
              <h3 id='other-conversations-title'>Cuộc trò chuyện khác</h3>
              <ul className='chat-conversation-list'>
                {otherConversations.map((item) => (
                  <li key={item.id}>
                    <Link
                      className='nav-link'
                      onClick={handleLeave}
                      to={`/customer/chat/${encodeURIComponent(item.id)}`}
                    >
                      {item.topic}
                      {item.bookingId ? ` · booking ${item.bookingId}` : ''} · {endedBy(item)?.status ?? item.status}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className='customer-chat-page'>
      <header className='customer-chat-header'>
        <p className='eyebrow'>Khách hàng</p>
        <h1>Chat với studio</h1>
        <p className='page-lead'>
          Nhắn tin cho GradStudio hoặc gửi yêu cầu đặt lịch. Mỗi booking có một cuộc trò chuyện riêng.
        </p>
        <p>
          <Link className='nav-link' to='/customer'>
            Về Tài khoản khách hàng
          </Link>
        </p>
      </header>
      <OutdatedNotice refusal={refusal} />
      {content}
    </div>
  );
}

export default CustomerChatPage;
