// Zero-dependency HTTP JSON API for the treasure game's auth + score storage.
// Backed by node:sqlite via ./db.js. Sessions are in-memory token -> userId.
const http = require('node:http');
const crypto = require('node:crypto');
const db = require('./db');

const PORT = process.env.API_PORT || 3001;

// In-memory session store: token (string) -> userId (number). Cleared on restart.
const sessions = new Map();

// Reads and JSON-parses a request body. Input: req (IncomingMessage).
// Output: Promise<object> ({} when empty or invalid JSON).
function readJson(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { resolve({}); }
    });
  });
}

// Sends a JSON response. Input: res, statusCode (number), payload (object). Output: none.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

// Resolves the logged-in user id from the Authorization: Bearer header.
// Input: req. Output: userId (number) or null.
function getUserId(req) {
  const token = (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '');
  return sessions.has(token) ? sessions.get(token) : null;
}

// Creates a session for a user and returns the new token.
// Input: userId (number). Output: token (string).
function startSession(userId) {
  const token = crypto.randomUUID();
  sessions.set(token, userId);
  return token;
}

const server = http.createServer(async (req, res) => {
  const { method } = req;
  const url = req.url.split('?')[0];

  try {
    if (method === 'POST' && url === '/api/signup') {
      const { username, password } = await readJson(req);
      if (!username || !password) return sendJson(res, 400, { error: '請輸入帳號與密碼' });
      let user;
      try { user = db.createUser(username, password); }
      catch { return sendJson(res, 409, { error: '帳號已存在' }); }
      return sendJson(res, 200, { token: startSession(user.id), username: user.username, best: null, recent: [] });
    }

    if (method === 'POST' && url === '/api/signin') {
      const { username, password } = await readJson(req);
      if (!username || !password) return sendJson(res, 400, { error: '請輸入帳號與密碼' });
      const user = db.verifyUser(username, password);
      if (!user) return sendJson(res, 401, { error: '帳號或密碼錯誤' });
      return sendJson(res, 200, { token: startSession(user.id), username: user.username, ...db.getUserScores(user.id) });
    }

    if (method === 'POST' && url === '/api/logout') {
      const token = (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '');
      sessions.delete(token);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && url === '/api/me') {
      const userId = getUserId(req);
      if (!userId) return sendJson(res, 401, { error: '未登入' });
      return sendJson(res, 200, { username: db.getUsername(userId), ...db.getUserScores(userId) });
    }

    if (method === 'POST' && url === '/api/scores') {
      const userId = getUserId(req);
      if (!userId) return sendJson(res, 401, { error: '未登入' });
      const { score } = await readJson(req);
      if (typeof score !== 'number') return sendJson(res, 400, { error: 'score 必須是數字' });
      db.addScore(userId, score);
      return sendJson(res, 200, db.getUserScores(userId));
    }

    sendJson(res, 404, { error: 'Not Found' });
  } catch (err) {
    sendJson(res, 500, { error: 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`🏴‍☠️ Treasure API 已啟動： http://localhost:${PORT}`);
  console.log('   前端 (npm run dev) 會透過 Vite proxy 把 /api 轉到這裡');
});
