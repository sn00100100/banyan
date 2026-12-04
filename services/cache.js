const store = new Map();

async function cached(key,ttlMs, loader) {
const hit = store.get(key);

if (hit && hit.expiresAt > Date.now()){
    return hit.value;
}

const value = await loader();
store.set(key, { value: value, expiresAt: Date.now() + ttlMs});

return value;
}

module.exports = { cached };