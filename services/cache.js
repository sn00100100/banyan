// Small in-memory cache with a time-to-live per key
const store = new Map();

async function cached(key, ttlMs, loader) {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  // store the promise before awaiting, so requests that arrive at the same time
  // share one API call instead of making multiple
  const value = loader();
  store.set(key, { value, expiresAt: Date.now() + ttlMs });

  try {
    return await value;
  } catch (err) {
    store.delete(key);
    throw err;
  }
}

module.exports = { cached };
