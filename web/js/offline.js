// NULLSPACE // Offline install + silent updates.
// Registers the generated service worker (web/sw.js). When a new deployment is detected the new
// version downloads in the background and a small "UPDATE READY" prompt appears; tapping it
// switches over and reloads. If ignored, the update applies on the next cold launch.

const DEV_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function showUpdatePrompt(worker) {
  if (document.getElementById('nsUpdateToast')) return;
  const el = document.createElement('div');
  el.id = 'nsUpdateToast';
  el.className = 'ns-update-toast';
  el.innerHTML = `<span><strong>UPDATE READY</strong> · new NULLSPACE build downloaded</span>
    <button class="btn-amber-sm" id="nsUpdateNow">RELOAD</button>
    <button class="btn-ghost-sm" id="nsUpdateLater">LATER</button>`;
  document.body.appendChild(el);
  el.querySelector('#nsUpdateNow').addEventListener('click', () => worker.postMessage('SKIP_WAITING'));
  el.querySelector('#nsUpdateLater').addEventListener('click', () => el.remove());
}

export function initOffline() {
  if (!('serviceWorker' in navigator)) return;
  const params = new URLSearchParams(location.search);
  // Keep local development cache-free unless explicitly testing offline mode with ?sw=1
  if (DEV_HOSTS.has(location.hostname) && params.get('sw') !== '1') return;

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      const watch = worker => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdatePrompt(worker);
        });
      };
      if (reg.waiting && navigator.serviceWorker.controller) showUpdatePrompt(reg.waiting);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      // Check for a new deployment whenever the app returns to the foreground (and hourly)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    } catch (err) {
      console.warn('[offline] service worker registration failed:', err);
    }
  });
}
