import { useState } from 'react';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import OutdatedNotice from '../components/OutdatedNotice.jsx';
import StaffJobCard from '../components/StaffJobCard.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/management.css';

function StaffHomePage() {
  const { user } = useAuth();
  usePageTitle(roleHomes.staff.title);
  const jobs = useApiData('/api/jobs', { keepData: true });
  const [refusal, setRefusal] = useState(null);

  const handleOutdated = (error) => {
    setRefusal(error);
    jobs.retry();
  };

  const handleJobSaved = (savedJob) => {
    setRefusal(null);
    jobs.setData((current) => current.map((job) => (job.id === savedJob.id ? savedJob : job)));
  };

  let content;
  if (jobs.isLoading && !jobs.data) {
    content = <LoadingState message='Đang tải công việc…' />;
  } else if (jobs.error) {
    content = <ErrorState error={jobs.error} onRetry={jobs.retry} />;
  } else if (jobs.data.length === 0) {
    content = <EmptyState message='Bạn chưa được giao công việc nào.' />;
  } else {
    content = (
      <ul className='management-list management-grid'>
        {jobs.data.map((job) => (
          <li key={job.id}>
            <StaffJobCard job={job} onOutdated={handleOutdated} onSaved={handleJobSaved} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className='management-page'>
      <h1>{roleHomes.staff.title}</h1>
      <p className='page-lead'>
        Xin chào, <strong>{user.name}</strong>.
      </p>
      <OutdatedNotice refusal={refusal} />
      {content}
    </div>
  );
}

export default StaffHomePage;
