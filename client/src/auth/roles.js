// Each role's home path and the screen name its home shows.
// The payment routes also belong to the customer, at the paths specified by the API.

export const roleHomes = {
  customer: { path: '/customer', title: 'Tài khoản khách hàng', label: 'Khách hàng' },
  admin: { path: '/admin', title: 'Quản lý tư vấn và lịch chụp', label: 'Admin' },
  staff: { path: '/staff', title: 'Công việc của tôi', label: 'Nhân viên' },
  superadmin: { path: '/superadmin', title: 'Quản trị hệ thống', label: 'Superadmin' },
};

function isUnder(pathname, base) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Where a user goes after signing in: the route asked for if their role may open it, else their home. */
export function getSignInTarget(role, from) {
  const home = roleHomes[role].path;
  if (!from) {
    return home;
  }
  const pathname = from.split('?')[0];
  const owner = ['/test-payment', '/payments'].some((base) => isUnder(pathname, base))
    ? 'customer'
    : Object.keys(roleHomes).find((key) => isUnder(pathname, roleHomes[key].path));
  return owner && owner !== role ? home : from;
}
