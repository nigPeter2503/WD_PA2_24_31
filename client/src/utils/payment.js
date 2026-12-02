export const paymentKindLabels = {
  deposit: 'Cọc 30%',
  remainder: 'Phần còn lại 70%',
};

// The contract supplies /#/… while the HashRouter takes the path inside the hash.
export function paymentRoute(url) {
  return url.slice(url.indexOf('#') + 1);
}
