export function toast(msg: string) {
  window.dispatchEvent(new CustomEvent('jimssa:toast', { detail: msg }))
}
