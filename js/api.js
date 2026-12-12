/**
 * SportCoach Mock API Wrapper (SV2)
 * Ưu tiên gọi JSON Server tại http://localhost:3000.
 * Nếu chưa bật JSON Server, tự động đọc db.json tĩnh và lưu thay đổi trên localStorage.
 */
(function (global) {
  const BASE_URL = "http://localhost:3000";
  const STORAGE_KEY = "sportcoach_mock_db_v1";

  function resolveDbJsonPath() {
    return window.location.pathname.includes("/pages/") ? "../db.json" : "./db.json";
  }

  async function ensureLocalSeed() {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) return JSON.parse(cached);

    const res = await fetch(resolveDbJsonPath());
    if (!res.ok) throw new Error("Không tải được db.json cục bộ.");
    const data = await res.json();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  }

  async function tryRemote(path, options) {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  const api = {
    async list(resource) {
      try {
        return await tryRemote(`/${resource}`);
      } catch (_) {
        const db = await ensureLocalSeed();
        return db[resource] || [];
      }
    },

    async getById(resource, id) {
      try {
        return await tryRemote(`/${resource}/${id}`);
      } catch (_) {
        const items = await api.list(resource);
        return items.find((item) => String(item.id) === String(id)) || null;
      }
    },

    async create(resource, payload) {
      try {
        return await tryRemote(`/${resource}`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } catch (_) {
        const db = await ensureLocalSeed();
        const items = db[resource] || [];
        const nextId = items.reduce((max, it) => Math.max(max, Number(it.id) || 0), 0) + 1;
        const created = { id: nextId, ...payload };
        db[resource] = [...items, created];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        return created;
      }
    },

    async update(resource, id, patch) {
      try {
        return await tryRemote(`/${resource}/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
      } catch (_) {
        const db = await ensureLocalSeed();
        const items = db[resource] || [];
        let updatedItem = null;
        db[resource] = items.map((item) => {
          if (String(item.id) === String(id)) {
            updatedItem = { ...item, ...patch };
            return updatedItem;
          }
          return item;
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        return updatedItem;
      }
    },

    async remove(resource, id) {
      try {
        await tryRemote(`/${resource}/${id}`, { method: "DELETE" });
        return true;
      } catch (_) {
        const db = await ensureLocalSeed();
        db[resource] = (db[resource] || []).filter((item) => String(item.id) !== String(id));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        return true;
      }
    },

    resetLocalCache() {
      localStorage.removeItem(STORAGE_KEY);
    },
  };

  global.SportCoachAPI = api;
})(window);
