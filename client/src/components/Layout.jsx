import { Link, useLocation } from 'react-router-dom';
import { roleHomes } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';

const imageSource = 'https://www.magnific.com/free-vector/twitch-banner-template-class-2023-graduation_40444019.htm';

function Layout({ children }) {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const isHomePage = pathname === '/';

  // Signing out only forgets the session; the route guard then shows sign-in on a protected page.
  const handleSignOut = () => {
    signOut();
  };

  return (
    <div className={`site-shell${isHomePage ? ' home-shell' : ''}`}>
      <header className='site-header'>
        <Link className='brand' to='/'>
          GradStudio
        </Link>
        <nav aria-label='Điều hướng chính' className='site-nav'>
          {user ? (
            <Link className='nav-link' to={roleHomes[user.role].path}>
              {roleHomes[user.role].title}
            </Link>
          ) : (
            <>
              <Link className='nav-link' to='/'>
                Trang chủ
              </Link>
              <Link className='nav-link' to='/sign-in'>
                Đăng nhập
              </Link>
            </>
          )}
        </nav>
        {user && (
          <div className='site-account'>
            <p className='site-user'>{user.name}</p>
            <button className='button button-secondary sign-out-button' type='button' onClick={handleSignOut}>
              Đăng xuất
            </button>
          </div>
        )}
      </header>
      <main className={`site-main${isHomePage ? ' site-main-home' : ''}`}>{children}</main>
      <footer className='site-footer'>
        <p>GradStudio · Tư vấn và đặt lịch chụp tại Thành phố Hồ Chí Minh</p>
        <p>
          Ảnh nền:{' '}
          <a href={imageSource} rel='noreferrer' target='_blank'>
            Designed by Magnific
          </a>
        </p>
      </footer>
    </div>
  );
}

export default Layout;
