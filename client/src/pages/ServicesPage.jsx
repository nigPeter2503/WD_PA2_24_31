import { useLayoutEffect, useRef, useState } from 'react';
import useAuth from '../auth/useAuth.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ServiceCard from '../components/ServiceCard.jsx';
import ServiceChat from '../components/ServiceChat.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatDate, formatMoney } from '../utils/format.js';
import '../styles/home.css';

// UI copy of the "how it works" strip; every service, price, photo and review comes from GET /api/catalog.
const PROCESS_STEPS = [
  {
    id: 'ask',
    title: 'Hỏi tư vấn',
    description: 'Nhắn tin hoặc gửi yêu cầu đặt lịch: loại buổi chụp, ngày, giờ và dịch vụ thêm.',
  },
  {
    id: 'check',
    title: 'Studio kiểm tra lịch',
    description: 'Studio rà soát lịch nhân viên và phòng chụp rồi đề xuất giờ trong cuộc trò chuyện.',
  },
  {
    id: 'agree',
    title: 'Thống nhất giờ',
    description: 'Bạn đồng ý hoặc từ chối giờ được đề xuất ngay trong cuộc trò chuyện.',
  },
  {
    id: 'deposit',
    title: 'Đặt cọc 30%',
    description:
      'Studio chỉ giữ lịch sau khi thanh toán cọc thành công và hệ thống kiểm tra lại nhân viên, phòng chụp.',
  },
];

function ServicesPage() {
  usePageTitle('Dịch vụ chụp ảnh');
  const { user } = useAuth();
  const catalog = useApiData('/api/catalog');
  const servicesTitleRef = useRef(null);
  const chatActionRef = useRef(null);
  const launcherRef = useRef(null);
  const [isChatExpanded, setIsChatExpanded] = useState(true);
  const [chatFocusRequest, setChatFocusRequest] = useState(0);

  useLayoutEffect(() => {
    if (chatFocusRequest === 0) {
      return;
    }
    const target = isChatExpanded ? chatActionRef.current : launcherRef.current;
    if (!target) {
      return;
    }
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: 'instant', block: isChatExpanded ? 'center' : 'nearest' });
  }, [chatFocusRequest, isChatExpanded]);

  const handleScrollToServices = () => {
    const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const title = servicesTitleRef.current;
    title.focus({ preventScroll: true });
    title.scrollIntoView({ behavior: isReducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const handleOpenChat = () => {
    setIsChatExpanded(true);
    setChatFocusRequest((request) => request + 1);
  };

  const handleMinimizeChat = () => {
    setIsChatExpanded(false);
    setChatFocusRequest((request) => request + 1);
  };

  const services = catalog.data?.services ?? [];
  const serviceNames = Object.fromEntries(services.map((service) => [service.id, service.name]));

  let servicesContent;
  if (catalog.isLoading) {
    servicesContent = <LoadingState message='Đang tải danh mục dịch vụ…' />;
  } else if (catalog.error) {
    servicesContent = <ErrorState error={catalog.error} onRetry={catalog.retry} />;
  } else if (services.length === 0) {
    servicesContent = <EmptyState message='Studio chưa có dịch vụ nào trong danh mục.' />;
  } else {
    servicesContent = (
      <div className='service-grid'>
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    );
  }

  return (
    <div className='home-page'>
      <section className='hero-section' aria-labelledby='home-title'>
        <div className='hero-row'>
          <div className='hero-copy'>
            <p className='eyebrow'>Studio ảnh tốt nghiệp &amp; chân dung</p>
            <h1 id='home-title'>
              <span>Lưu lại ngày</span>
              <em>ra trường</em>
              <span>theo cách của bạn</span>
            </h1>
            <p className='hero-description'>
              Kỷ yếu lớp, tốt nghiệp, chân dung CV – xem gói và giá, rồi nhắn tin với studio để chọn giờ chụp.
            </p>
            <div className='hero-actions'>
              <button className='button button-primary' onClick={handleScrollToServices} type='button'>
                Xem gói chụp
              </button>
              <button className='button button-secondary' onClick={handleOpenChat} type='button'>
                Chat với studio
              </button>
            </div>
            {!user && <p className='role-note'>Khách hàng đăng nhập để nhắn tin và gửi yêu cầu đặt lịch.</p>}
            <ul aria-label='Thông tin dịch vụ' className='value-strip'>
              <li>Tư vấn trực tiếp trên web</li>
              <li>Chọn gói rõ ràng</li>
              <li>Xem lịch chụp của bạn</li>
            </ul>
          </div>
          <ServiceChat
            actionRef={chatActionRef}
            isExpanded={isChatExpanded}
            launcherRef={launcherRef}
            onMinimize={handleMinimizeChat}
            onReopen={handleOpenChat}
          />
        </div>
        <button className='scroll-cue' onClick={handleScrollToServices} type='button'>
          <span>Cuộn xuống</span>
          <svg aria-hidden='true' focusable='false' viewBox='0 0 24 24'>
            <path
              d='M12 4v15m-6-6 6 6 6-6'
              fill='none'
              stroke='currentColor'
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth='1.7'
            />
          </svg>
        </button>
      </section>

      <section aria-labelledby='services-title' className='services-section' id='services'>
        <div className='section-heading services-heading'>
          <p className='eyebrow'>Dịch vụ GradStudio</p>
          <h2 id='services-title' ref={servicesTitleRef} tabIndex={-1}>
            Gói chụp và bảng giá
          </h2>
        </div>
        {servicesContent}
      </section>

      {catalog.data && (
        <>
          <section aria-labelledby='extras-title' className='extras-section'>
            <div className='section-heading'>
              <p className='eyebrow'>Thêm cho buổi chụp</p>
              <h2 id='extras-title'>Dịch vụ thêm</h2>
            </div>
            {catalog.data.extras.length === 0 ? (
              <EmptyState message='Studio chưa có dịch vụ thêm.' />
            ) : (
              <ul className='extra-list'>
                {catalog.data.extras.map((extra) => (
                  <li className='extra-item card' key={extra.id}>
                    <h3>{extra.name}</h3>
                    <p className='extra-price price'>{formatMoney(extra.price)} / buổi chụp</p>
                    <p>{extra.description}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby='sample-title' className='sample-section'>
            <div className='section-heading'>
              <p className='eyebrow'>Ảnh mẫu (minh họa)</p>
              <h2 id='sample-title'>Sắc màu ngày tốt nghiệp</h2>
            </div>
            {catalog.data.samples.length === 0 ? (
              <EmptyState message='Studio chưa có ảnh mẫu.' />
            ) : (
              <div className='sample-grid'>
                {catalog.data.samples.map((sample) => (
                  <figure className='sample-card' key={sample.id}>
                    <img alt={sample.alt} height='480' src={sample.imageUrl} width='640' />
                    <figcaption>{sample.title}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby='reviews-title' className='reviews-section'>
            <div className='section-heading'>
              <p className='eyebrow'>Khách hàng nói gì</p>
              <h2 id='reviews-title'>Đánh giá</h2>
            </div>
            {catalog.data.reviews.length === 0 ? (
              <EmptyState message='Chưa có đánh giá nào.' />
            ) : (
              <ul className='review-list'>
                {catalog.data.reviews.map((review) => (
                  <li className='review-card card' key={review.id}>
                    <h3>{review.customerName}</h3>
                    <p className='review-rating'>
                      <span aria-hidden='true'>
                        {'★'.repeat(review.rating)}
                        {'☆'.repeat(Math.max(0, 5 - review.rating))}
                      </span>{' '}
                      {review.rating}/5 điểm
                    </p>
                    <blockquote className='review-text'>
                      <p>{review.text}</p>
                    </blockquote>
                    <p className='review-meta'>
                      {serviceNames[review.serviceId] && <>{serviceNames[review.serviceId]} · </>}
                      <time dateTime={review.date}>{formatDate(review.date)}</time>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section aria-labelledby='process-title' className='process-section'>
        <div className='section-heading'>
          <p className='eyebrow'>Các bước tiếp theo</p>
          <h2 id='process-title'>Từ câu hỏi đến buổi chụp</h2>
        </div>
        <ol className='process-list'>
          {PROCESS_STEPS.map((step, index) => (
            <li key={step.id}>
              <span className='process-number'>0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby='closing-title' className='closing-section'>
        <p className='eyebrow'>Cùng bắt đầu</p>
        <h2 id='closing-title'>Bạn muốn kể câu chuyện nào?</h2>
        <button className='button button-primary' onClick={handleOpenChat} type='button'>
          Chat với studio
        </button>
      </section>
    </div>
  );
}

export default ServicesPage;
