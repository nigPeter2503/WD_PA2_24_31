export const paymentKindLabels = {
  deposit: 'Cọc 30%',
  remainder: 'Phần còn lại 70%',
};

export function getPaymentOffer(booking, kind) {
  if (!Array.isArray(booking.payments)) {
    return { message: 'Chưa có trạng thái giao dịch mới nhất. Vui lòng kiểm tra lại booking.' };
  }
  const review = booking.payments.find((payment) => payment.needsReview);
  if (review) {
    return { message: 'Booking có khoản thanh toán đang chờ studio đối soát. Vui lòng không thanh toán lại.' };
  }
  const latest = booking.payments.findLast((payment) => payment.kind === kind);
  if (latest && latest.canRetry !== true) {
    return { message: latest.message ?? 'Hiện không thể bắt đầu thanh toán mới cho khoản này.' };
  }
  return { message: null };
}

const SANDBOX_HOSTS = new Set(['sandbox.vnpaytest.vn', 'sandbox.vnpayment.vn']);
const RETURN_KEY = 'gradstudio.payment-return';
const HINT_KEY = 'gradstudio.payment-hint';
const RETURN_LIFETIME = 30 * 60 * 1000;
const PAYMENT_ID = /^pay-(\d+)-\d+$/;

export function sandboxCheckoutUrl(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    !SANDBOX_HOSTS.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    url.hash ||
    url.pathname !== '/paymentv2/vpcpay.html' ||
    !url.search
  )
    return null;
  return url.href;
}

export function savePaymentHint(id) {
  if (!isPaymentId(id)) return;
  try {
    window.sessionStorage.setItem(HINT_KEY, id);
  } catch {
    // A hint is optional. The signed result identifies the payment on the server.
  }
}

export function isPaymentId(id) {
  return typeof id === 'string' && PAYMENT_ID.test(id);
}

export function getPaymentHint() {
  try {
    const id = window.sessionStorage.getItem(HINT_KEY);
    const match = id?.match(PAYMENT_ID);
    return match ? { id, bookingId: 'GS-' + match[1] } : null;
  } catch {
    return null;
  }
}

export function readPaymentReturn() {
  try {
    const stored = window.sessionStorage.getItem(RETURN_KEY);
    if (stored === null) return null;
    const record = JSON.parse(stored);
    const age = Date.now() - record?.receivedAt;
    if (typeof record?.text === 'string' && record.text && Number.isFinite(age) && age >= 0 && age < RETURN_LIFETIME) {
      return { ...record, stored, remaining: RETURN_LIFETIME - age };
    }
    window.sessionStorage.removeItem(RETURN_KEY);
    window.sessionStorage.removeItem(HINT_KEY);
  } catch {
    try {
      window.sessionStorage.removeItem(RETURN_KEY);
    } catch {
      // Access may be blocked.
    }
  }
  return null;
}

export function clearPaymentReturn(record) {
  try {
    if (window.sessionStorage.getItem(RETURN_KEY) !== record.stored) return false;
    window.sessionStorage.removeItem(RETURN_KEY);
    window.sessionStorage.removeItem(HINT_KEY);
    return true;
  } catch {
    return false;
  }
}

// App-level expiry also runs while the user signs in or switches accounts.
export function watchPaymentReturnExpiry() {
  let timer;
  const check = () => {
    window.clearTimeout(timer);
    const record = readPaymentReturn();
    if (record) timer = window.setTimeout(check, record.remaining);
  };
  check();
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('pageshow', check);
    document.removeEventListener('visibilitychange', check);
  };
}
