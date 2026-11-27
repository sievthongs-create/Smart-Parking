// Clean Client-Side Route Manager for Single-URL & Role-Guarded Navigation
// Supports HTML5 History API, path-based routing, and deep linking across roles

export type AppRoute =
  | '/'
  | '/parking'
  | '/bookings'
  | '/pass'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/dashboard'
  | '/manager'
  | '/admin'
  | '/developer'
  | '/profile'
  | '/docs';

export function normalizePath(path: string): AppRoute {
  const clean = (path || '/').split('?')[0].split('#')[0].toLowerCase();
  switch (clean) {
    case '':
    case '/':
      return '/';
    case '/parking':
    case '/search':
    case '/map':
      return '/parking';
    case '/bookings':
    case '/my-bookings':
    case '/reservations':
      return '/bookings';
    case '/pass':
    case '/passes':
    case '/subscription':
    case '/subscriptions':
      return '/pass';
    case '/login':
      return '/login';
    case '/register':
    case '/signup':
      return '/register';
    case '/forgot-password':
    case '/reset-password':
      return '/forgot-password';
    case '/dashboard':
    case '/driver':
    case '/home':
      return '/dashboard';
    case '/manager':
    case '/operator':
      return '/manager';
    case '/admin':
    case '/administrator':
      return '/admin';
    case '/developer':
    case '/dev':
      return '/developer';
    case '/profile':
    case '/account':
      return '/profile';
    case '/docs':
    case '/architecture':
      return '/docs';
    default:
      return '/';
  }
}

export function getCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return '/';
  const path = normalizePath(window.location.pathname);
  const hasUser = !!localStorage.getItem('spc_auth_user');
  const isGuest = sessionStorage.getItem('spc_guest_browsing') === 'true';
  // On first viewing of website without an active session or explicit guest browsing, show login/register panel
  if (!hasUser && !isGuest && (path === '/' || path === '/dashboard')) {
    return '/login';
  }
  return path;
}

export function navigateTo(path: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const target = normalizePath(path);
  if (replace) {
    window.history.replaceState({ route: target }, '', target);
  } else {
    window.history.pushState({ route: target }, '', target);
  }
  window.dispatchEvent(new CustomEvent('spc-route-change', { detail: { route: target } }));
}

export function getDashboardRouteForRole(role: string): AppRoute {
  switch (role) {
    case 'developer':
      return '/developer';
    case 'admin':
      return '/admin';
    case 'operator':
      return '/manager';
    case 'driver':
    default:
      return '/dashboard';
  }
}
