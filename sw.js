/* Service worker de Mi gym.
   Objetivo: que la app abra en el gimnasio sin señal, siempre.
   Subí el número de VERSION cada vez que cambies index.html. */
const VERSION = "mi-gym-v22";

const SHELL = [
  ".",
  "index.html",
  "manifest.json",
  "fonts.css",
  "fonts/barlow-400.woff2",
  "fonts/barlow-500.woff2",
  "fonts/barlow-600.woff2",
  "fonts/barlow-condensed-600.woff2",
  "fonts/barlow-condensed-800.woff2",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      // addAll falla entero si un archivo falla; los agrego de a uno para no romper la instalación.
      await Promise.all(
        SHELL.map((url) => cache.add(new Request(url, { cache: "reload" })).catch(() => {})),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

// Red con límite de paciencia: si en 2,5 s no contestó, uso lo que tengo guardado.
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (err) => {
        clearTimeout(t);
        reject(err);
      },
    );
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  /* version.json es el que avisa si hay versión nueva, así que NUNCA puede salir
     de la caché: si lo guardara, el aviso quedaría congelado en la versión vieja
     para siempre y sería inútil. Va siempre a la red y no se guarda. */
  if (new URL(req.url).pathname.endsWith("/version.json")) return;

  // Al abrir la app: intento traer la versión nueva, pero nunca me quedo esperando.
  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        try {
          const res = await withTimeout(fetch(req), 2500);
          /* Una respuesta con error no reemplaza la copia buena que ya tengo.
             Y tampoco la reemplaza una descarga CORTADA: si la señal se corta a
             la mitad, la respuesta igual llega con estado 200 y antes se guardaba
             así, truncada. Un index.html cortado deja el <script> sin cerrar, no
             se ejecuta nada, y la app queda para siempre en "Cargando tu
             registro…" — que es exactamente lo que le pasó a Lucas el 11/12/2026.
             Antes de guardar compruebo que el archivo termine donde tiene que
             terminar. Si no, devuelvo lo descargado pero no piso la copia buena. */
          if (res.ok) {
            const txt = await res.clone().text();
            if (/<\/html>\s*$/i.test(txt)) {
              (await caches.open(VERSION)).put(
                "index.html",
                new Response(txt, { headers: { "Content-Type": "text/html;charset=utf-8" } }),
              );
            }
          }
          return res;
        } catch (err) {
          return (
            (await caches.match("index.html")) ||
            (await caches.match(".")) ||
            new Response("Sin conexión y sin copia guardada.", {
              status: 503,
              headers: { "Content-Type": "text/plain;charset=utf-8" },
            })
          );
        }
      })(),
    );
    return;
  }

  // Fuentes, íconos, css: lo guardado primero, que no cambia casi nunca.
  e.respondWith(
    (async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(VERSION)).put(req, res.clone());
      return res;
    })(),
  );
});
