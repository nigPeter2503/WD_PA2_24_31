import { formatMoney } from '../utils/format.js';
import EmptyState from './EmptyState.jsx';

// One service of GET /api/catalog with its packages and prices (G1).
function ServiceCard({ service }) {
  return (
    <article className='service-card card'>
      <div aria-hidden='true' className={`service-mark service-mark-${service.id}`}>
        {service.name.charAt(0)}
      </div>
      <h3>{service.name}</h3>
      <p>{service.description}</p>
      <p className='service-price'>
        Từ {formatMoney(service.fromPrice)} / {service.priceUnit}
      </p>
      {service.packages.length === 0 ? (
        <EmptyState message='Dịch vụ này chưa có gói chụp.' />
      ) : (
        <ul aria-label={`Các gói ${service.name}`} className='package-list'>
          {service.packages.map((photoPackage) => (
            <li className='package-item' key={photoPackage.id}>
              <h4>{photoPackage.name}</h4>
              <p className='package-price price'>
                {formatMoney(photoPackage.price)} / {photoPackage.priceUnit}
              </p>
              <p>{photoPackage.description}</p>
              <ul className='package-facts'>
                <li>{photoPackage.durationMinutes} phút chụp</li>
                <li>{photoPackage.editedPhotos} ảnh chỉnh sửa</li>
                <li>{photoPackage.includesMakeup ? 'Đã gồm makeup' : 'Chưa gồm makeup'}</li>
              </ul>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default ServiceCard;
