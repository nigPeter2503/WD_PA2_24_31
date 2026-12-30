import { Link } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

function CustomerHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.customer.title);

  return (
    <div className='page'>
      <h1>{roleHomes.customer.title}</h1>
      <p className='page-lead'>
        Xin chào, <strong>{user.name}</strong>.
      </p>
      <p>Bạn đang đăng nhập với vai trò {roleHomes.customer.label}.</p>
      <nav aria-label='Trang của khách hàng'>
        <ul className='home-links'>
          <li className='home-link-item'>
            <Link className='button button-primary' to='/customer/chat'>
              Chat với studio
            </Link>
            <p>Nhắn tin với studio hoặc gửi yêu cầu đặt lịch: loại buổi chụp, ngày, giờ mong muốn và dịch vụ thêm.</p>
          </li>
          <li className='home-link-item'>
            <Link className='button button-secondary' to='/customer/bookings'>
              Lịch chụp của tôi
            </Link>
            <p>Xem booking, thanh toán, chọn ảnh và theo dõi nhắc lịch.</p>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default CustomerHomePage;
