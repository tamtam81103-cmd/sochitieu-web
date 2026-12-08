// Cho phép mở Sổ Chi Tiêu khi không có mạng. Không bao giờ lưu dữ liệu cá nhân ở đây (chỉ file giao diện).
const CACHE = 'sochitieu-v10'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  const url = new URL(req.url)
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')
  const isVault = url.pathname.endsWith('vault.json')
  if (isPage || isVault) {
    // Ưu tiên mạng (để luôn có bản mới), mất mạng thì dùng bản đã lưu
    e.respondWith(
      // no-store: không lấy bản cũ trong bộ nhớ đệm của trình duyệt (GitHub giữ tới 10 phút)
      fetch(url.href, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
          return res
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./')))
    )
    return
  }
  // File giao diện có tên kèm mã băm -> dùng bản đã lưu nếu có
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        })
    )
  )
})
