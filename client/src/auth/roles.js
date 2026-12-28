// Each role's home path and the screen name its home shows.
// The payment routes also belong to the customer, at the paths specified by the API.

export const roleHomes = {
  customer: { path: '/customer', title: 'Tài khoản khách hàng', label: 'Khách hàng' },
  admin: { path: '/admin', title: 'Quản lý tư vấn và lịch chụp', label: 'Admin' },
  staff: { path: '/staff', title: 'Công việc của tôi', label: 'Nhân viên' },
  superadmin: { path: '/superadmin', title: 'Quản trị hệ thống', label: 'Superadmin' },
};

const PAYMENTS_PATH = '/payments';

// The router ignores letter case in paths, so this does too.
function isUnder(pathname, base) {
  const path = pathname.toLowerCase();
  return path === base || path.startsWith(`${base}/`);
}

/**
 * The route to come back to after signing in, or null when it is not a path of this app.
 * The query is kept, except one that may hold a payment gateway's signed result.
 */
export function getReturnPath(route) {
  if (typeof route !== 'string' || !/^\/(?![/\\])[^\t\n\r]*$/.test(route)) {
    return null;
  }
  // The base only lets URL resolve dot segments; it is never opened.
  const { pathname, search, searchParams } = new URL(route, 'http://localhost');
  const hasGatewayResult = isUnder(pathname, PAYMENTS_PATH)
    || [...searchParams.keys()].some((key) => key.toLowerCase().startsWith('vnp_'));
  return hasGatewayResult ? pathname : `${pathname}${search}`;
}

/** Where a user goes after signing in: the route asked for if it belongs to their role, else their home. */
export function getSignInTarget(role, from) {
  const home = roleHomes[role].path;
  const target = getReturnPath(from);
  if (!target) {
    return home;
  }
  const pathname = target.split('?')[0];
  // Let the return route guard explain insufficient access after signing in.
  if (pathname.toLowerCase() === '/payments/return') return target;
  const owner = isUnder(pathname, PAYMENTS_PATH)
    ? 'customer'
    : Object.keys(roleHomes).find((key) => isUnder(pathname, roleHomes[key].path));
  return owner === role ? target : home;
}
