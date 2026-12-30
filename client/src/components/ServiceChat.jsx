import { Link } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import './ServiceChat.css';

const CUSTOMER_CHAT_PATH = '/customer/chat';

// The home page chat box: in normal page flow, expanded by default, minimisable in place.
// It holds no conversation of its own; the customer's real conversation is on /customer/chat.
function ServiceChat({ actionRef, isExpanded, launcherRef, onMinimize, onReopen }) {
  const { user } = useAuth();

  let body;
  if (!user) {
    body = (
      <>
        <p>
          Đăng nhập bằng tài khoản khách hàng để nhắn tin với studio hoặc gửi yêu cầu đặt lịch: loại buổi chụp, ngày,
          giờ mong muốn và dịch vụ thêm.
        </p>
        <Link
          className='button button-primary service-chat-action'
          ref={actionRef}
          state={{ from: CUSTOMER_CHAT_PATH }}
          to='/sign-in'
        >
          Đăng nhập để chat
        </Link>
      </>
    );
  } else if (user.role === 'customer') {
    body = (
      <>
        <p>
          Xin chào {user.name}. Cuộc trò chuyện của bạn với studio và form yêu cầu đặt lịch ở trang Chat với studio.
        </p>
        <Link className='button button-primary service-chat-action' ref={actionRef} to={CUSTOMER_CHAT_PATH}>
          Mở cuộc trò chuyện
        </Link>
      </>
    );
  } else {
    const home = roleHomes[user.role];
    body = (
      <>
        <p>Chat với studio dành cho khách hàng. Bạn đang đăng nhập với vai trò {home.label}.</p>
        <Link className='button button-secondary service-chat-action' ref={actionRef} to={home.path}>
          Về trang {home.title}
        </Link>
      </>
    );
  }

  return (
    <section aria-labelledby='service-chat-title' className='service-chat' id='chat'>
      <div className='service-chat-panel' hidden={!isExpanded} id='chat-panel'>
        <header className='service-chat-header'>
          <div className='service-chat-identity'>
            <div aria-hidden='true' className='service-chat-avatar'>
              G
            </div>
            <h2 className='service-chat-name' id='service-chat-title'>
              Chat với GradStudio
            </h2>
          </div>
          <button
            aria-controls='chat-panel'
            aria-expanded='true'
            aria-label='Thu nhỏ chat'
            className='service-chat-minimize'
            onClick={onMinimize}
            type='button'
          >
            <svg aria-hidden='true' focusable='false' viewBox='0 0 24 24'>
              <path d='M5 12h14' fill='none' stroke='currentColor' strokeLinecap='round' strokeWidth='1.8' />
            </svg>
          </button>
        </header>
        <div className='service-chat-body'>{body}</div>
      </div>
      {!isExpanded && (
        <button
          aria-controls='chat-panel'
          aria-expanded='false'
          aria-label='Mở chat với GradStudio'
          className='service-chat-launcher'
          onClick={onReopen}
          ref={launcherRef}
          type='button'
        >
          <svg aria-hidden='true' focusable='false' viewBox='0 0 24 24'>
            <path
              d='M4 5.75A2.75 2.75 0 0 1 6.75 3h10.5A2.75 2.75 0 0 1 20 5.75v7.5A2.75 2.75 0 0 1 17.25 16H11l-5 4v-4.25A2.75 2.75 0 0 1 4 13.25z'
              fill='none'
              stroke='currentColor'
              strokeLinejoin='round'
              strokeWidth='1.7'
            />
          </svg>
        </button>
      )}
    </section>
  );
}

export default ServiceChat;
