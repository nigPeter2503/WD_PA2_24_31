import { Link } from 'react-router-dom';
import CreateAdminForm from '../components/CreateAdminForm.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/management.css';

function SuperadminAdminsPage() {
  usePageTitle('Tài khoản Admin');
  const admins = useApiData('/api/admins');

  const handleCreated = (admin) => {
    admins.setData((current) => [...current, admin]);
  };

  let content;
  if (admins.isLoading) {
    content = <LoadingState message='Đang tải tài khoản Admin…' />;
  } else if (admins.error) {
    content = <ErrorState error={admins.error} onRetry={admins.retry} />;
  } else {
    content = (
      <div className='management-columns'>
        <section aria-labelledby='admin-accounts-title' className='management-stack'>
          <h2 id='admin-accounts-title'>Danh sách tài khoản</h2>
          {admins.data.length === 0 ? (
            <EmptyState message='Chưa có tài khoản Admin nào.' />
          ) : (
            <ul className='management-list'>
              {admins.data.map(({ id, name, email }) => (
                <li className='card management-stack' key={id}>
                  <strong>{name}</strong>
                  <p>{email}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <CreateAdminForm onCreated={handleCreated} />
      </div>
    );
  }

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>Tài khoản Admin</h1>
        <div>
          <Link className='nav-link' to='/superadmin'>
            Về trang Quản trị hệ thống
          </Link>
        </div>
      </header>
      {content}
    </div>
  );
}

export default SuperadminAdminsPage;
