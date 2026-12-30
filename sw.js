// Guarda uma cópia dos arquivos deste endereço, para abrir sem internet, e a renova em segundo plano.
const COPIA = registration.scope + '#1', ARQUIVOS = ['./', 'app.bin', 'manifest.webmanifest', 'icone-192.png'];

addEventListener('install', e => e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARQUIVOS)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const nome of await caches.keys()) if (nome.startsWith(registration.scope + '#') && nome !== COPIA) await caches.delete(nome);
  await clients.claim();
})()));

addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.search) return;
  e.respondWith(responder(e, u.origin + u.pathname));
});

async function responder(e, endereco) {
  const copia = await caches.open(COPIA), guardada = await copia.match(endereco), nova = renovar(copia, endereco, guardada);
  if (!guardada) return nova;
  e.waitUntil(nova.catch(() => {}));
  return guardada;
}

// Avisa as telas abertas quando algum arquivo mudou.
async function renovar(copia, endereco, antes) {
  const r = await fetch(endereco, { cache: 'no-cache' });
  if (!r.ok) return r;
  const mudou = antes && antes.headers.get('etag') !== r.headers.get('etag');
  await copia.put(endereco, r.clone());
  if (mudou) (await clients.matchAll()).forEach(c => c.postMessage('nova'));
  return r;
}
