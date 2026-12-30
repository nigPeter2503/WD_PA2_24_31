import { Link } from 'react-router-dom';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StudioSettingsForm from '../components/StudioSettingsForm.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/management.css';

function SuperadminSettingsPage() {
  usePageTitle('Cài đặt hệ thống');
  const settings = useApiData('/api/settings');

  let content;
  if (settings.isLoading) {
    content = <LoadingState message='Đang tải cài đặt hệ thống…' />;
  } else if (settings.error) {
    content = <ErrorState error={settings.error} onRetry={settings.retry} />;
  } else {
    content = <StudioSettingsForm settings={settings.data} onSaved={settings.setData} />;
  }

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>Cài đặt hệ thống</h1>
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

export default SuperadminSettingsPage;
