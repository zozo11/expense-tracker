// Minimal API server for db.json using json-server
// Exposes:
// - REST at /expenses (GET, POST, PATCH, DELETE)
// - Same routes also under /api (e.g., /api/expenses) for namespacing

const path = require('path');
const jsonServer = require('json-server');
const crypto = require('crypto');

const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, '..', 'db.json'));
const middlewares = jsonServer.defaults({ logger: true });

server.use(middlewares);
server.use(jsonServer.bodyParser);

// Helper to access the lowdb instance
const db = router.db; // lowdb instance

// ----- Simple JWT helpers (HS256) without external deps -----
const JWT_SECRET = (process.env && process.env.JWT_SECRET) || 'dev-secret';
function base64urlJSON(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}
function signJWT(payload, expiresInSec = 3600) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const body = { ...payload, iat: now, exp: now + expiresInSec };
  const unsigned = `${base64urlJSON(header)}.${base64urlJSON(body)}`;
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(unsigned).digest('base64url');
  return `${unsigned}.${sig}`;
}

function verifyJWT(token) {
  try {
    const [h, b, s] = token.split('.');
    if (!h || !b || !s) return null;
    const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${h}.${b}`).digest('base64url');
    if (expected !== s) return null;
    const body = JSON.parse(Buffer.from(b, 'base64url').toString('utf8'));
    if (typeof body.exp === 'number' && Math.floor(Date.now() / 1000) > body.exp) return null;
    return body;
  } catch {
    return null;
  }
}

// ----- Custom API (namespaced under /api) -----
// GET /api/expenses -> list all
server.get('/api/expenses', (req, res) => {
  try {
    const items = db.get('expenses').value() || [];
    console.log('[Server] GET /api/expenses ->', Array.isArray(items) ? items.length : 0, 'items');
    res.json(items);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// ----- Auth: Login to get a JWT and store it on the user in db.json -----
// Expects body: { username, password }
server.post('/api/auth/login', (req, res) => {
  try {
    ensureCollections();
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });

    // Users collection shape is flexible; we use fields from your types: user_name, user_id, password
    const usersCol = db.get('users');
    const user = usersCol.find({ user_name: String(username) }).value();
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (String(user.password) !== String(password)) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signJWT({ sub: user.user_id ?? user.id ?? String(user.user_name), user_name: user.user_name }, 3600);
    const token_expires = new Date(Date.now() + 3600 * 1000).toISOString();

    usersCol
      .find({ user_name: String(username) })
      .assign({ token, token_expires, is_login: true })
      .write();

    res.json({ token, user: { user_id: user.user_id ?? user.id, user_name: user.user_name }, token_expires });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// ----- Auth: Register (create account) and return a JWT -----
// Expects body: { username, password, currency? }
server.post('/api/auth/register', (req, res) => {
  try {
    ensureCollections();
    const { username, password, currency } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });

    const usersCol = db.get('users');
    const existing = usersCol.find({ user_name: String(username) }).value();
    if (existing) return res.status(409).json({ error: 'username already exists' });

    // Create new user_id; prefer numeric incremental id if numbers exist
    const all = usersCol.value() || [];
    const maxId = all
      .map((u) => (typeof u.user_id === 'number' ? u.user_id : typeof u.id === 'number' ? u.id : 0))
      .reduce((a, b) => Math.max(a, b), 0);
    const user_id = maxId + 1;

    const token = signJWT({ sub: user_id, user_name: String(username) }, 3600);
    const token_expires = new Date(Date.now() + 3600 * 1000).toISOString();

    const newUser = {
      user_id,
      user_name: String(username),
      password: String(password), // NOTE: plain text for demo; replace with hash in production
      is_login: true,
      token,
      token_expires,
    };
    if (currency) newUser.currency = currency;

    usersCol.push(newUser).write();
    const count = (db.get('users').value() || []).length;
    console.log('[Server] REGISTER created user', user_id, 'total users:', count);

    res.status(201).json({ token, token_expires, user: { user_id, user_name: String(username) } });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/expenses -> create
server.post('/api/expenses', (req, res) => {
  try {
    const data = req.body || {};
    console.log('[Server] POST /api/expenses body', data);
    if (!data.title || typeof data.amount !== 'number') {
      return res.status(400).json({ error: 'title and numeric amount are required' });
    }
    const list = db.get('expenses');
    const newId = Date.now();

    // Idempotency: if client sends an id that already exists, return existing item
    let incomingId = data.id;
    if (incomingId !== undefined) {
      const parsedId = isNaN(Number(incomingId)) ? incomingId : Number(incomingId);
      const exists = list.find({ id: parsedId }).value();
      if (exists) {
        console.log('[Server] duplicate POST detected, returning existing', exists.id);
        return res.status(200).json(exists);
      }
    }

    // Ignore temporary client ids (e.g., "tmp_...") and always assign a server id
    const assignId = typeof incomingId === 'string' && incomingId.startsWith('tmp_') ? newId : (incomingId ?? newId);
    const toNumber = (v, def = 0) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : def;
    };
    const item = {
      id: assignId,
      title: String(data.title),
      amount: Number(data.amount),
      category: data.category ?? undefined,
      date: data.date || new Date().toISOString(),
      user_id: toNumber(data.user_id, 0),
    };
    list.push(item).write();
    console.log('[Server] created', item);
    res.status(201).json(item);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// PATCH /api/expenses/:id -> update
server.patch('/api/expenses/:id', (req, res) => {
  try {
    const idParam = req.params.id;
    const id = isNaN(Number(idParam)) ? idParam : Number(idParam);
    const changes = req.body || {};
    console.log('[Server] PATCH /api/expenses', id, 'changes', changes);
    const list = db.get('expenses');
    const existing = list.find({ id }).value();
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const updated = { ...existing, ...changes };
    if (typeof changes.user_id !== 'undefined') {
      const n = Number(changes.user_id);
      updated.user_id = Number.isFinite(n) ? n : 0;
    }
    list.find({ id }).assign(updated).write();
    console.log('[Server] updated', updated);
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// DELETE /api/expenses/:id -> delete
server.delete('/api/expenses/:id', (req, res) => {
  try {
    const idParam = req.params.id;
    const id = isNaN(Number(idParam)) ? idParam : Number(idParam);
    console.log('[Server] DELETE /api/expenses', id);
    const list = db.get('expenses');
    const existing = list.find({ id }).value();
    if (!existing) return res.status(404).json({ error: 'Not found' });
    list.remove({ id }).write();
    console.log('[Server] deleted', id);
    res.status(204).end();
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/setting -> updateSetting
// ----- Settings APIs -----
// Get a user's settings by id
server.get('/api/settings/:id', (req, res) => {
  try {
    ensureCollections();
    const idParam = req.params.id;
    const id = isNaN(Number(idParam)) ? idParam : Number(idParam);
    const user = db.get('users').find({ user_id: id }).value() || db.get('users').find({ id }).value();
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password, ...safe } = user; // do not expose password
    res.json(safe);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// Update a user's settings by id (requires Bearer token)
server.patch('/api/settings/:id', (req, res) => {
  try {
    ensureCollections();
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    const payload = token ? verifyJWT(token) : null;
    if (!payload) return res.status(401).json({ error: 'Unauthorized' });

    const idParam = req.params.id;
    const id = isNaN(Number(idParam)) ? idParam : Number(idParam);
    const usersCol = db.get('users');
    const existing = usersCol.find({ user_id: id }).value() || usersCol.find({ id }).value();
    if (!existing) return res.status(404).json({ error: 'User not found' });

    // Optional: ensure token subject matches the user being edited
    if (payload.sub != null && String(payload.sub) !== String(existing.user_id ?? existing.id)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const changes = req.body || {};
    // Prevent updating sensitive fields directly unless provided intentionally
    const allowed = {};
    if (typeof changes.currency !== 'undefined') allowed.currency = changes.currency;
    if (typeof changes.user_name !== 'undefined') allowed.user_name = String(changes.user_name);
    if (typeof changes.is_login !== 'undefined') allowed.is_login = !!changes.is_login;
    // Password change (plain for demo; hash in real apps)
    if (typeof changes.password !== 'undefined') allowed.password = String(changes.password);

    usersCol
      .find({ user_id: existing.user_id ?? existing.id })
      .assign(allowed)
      .write();

    const updated = usersCol.find({ user_id: existing.user_id ?? existing.id }).value();
    const { password, ...safe } = updated;
    res.json(safe);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// Also expose default json-server routes at root and /api (for convenience)
server.use('/api', router);
// Ensure base collections exist to avoid 404s on first write
function ensureCollections() {
  try {
    if (!db.has('users').value()) db.set('users', []).write();
    if (!db.has('expenses').value()) db.set('expenses', []).write();
  } catch (_) {
    // no-op; json-server/lowdb will throw only if file is unreadable
  }
}
ensureCollections();

server.use(router);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
