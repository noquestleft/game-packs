import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import vm from 'node:vm';
import { checkpoint } from './storage.mjs';

const root = import.meta.dirname;
const file = path.join(os.homedir(), '.leonida-companion', 'progress.json');
const max = vm.runInNewContext(fs.readFileSync(path.join(root, 'campaign.js'), 'utf8') + ';missions.length');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain',
};
let current = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;

export async function handler(req, res) {
  const send = (code, data) => {
    res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/progress') {
      if (req.method === 'GET') return send(200, current);
      if (req.method !== 'PUT' || req.headers['content-type'] !== 'application/json') return send(405, {});
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(403, {});
      let body = '';
      req.setEncoding('utf8');
      for await (const part of req) {
        body += part;
        if (body.length > 1500000) return send(413, {});
      }
      const data = JSON.parse(body);
      if (data.revision !== (current?.revision ?? 0)) return send(409, current);
      if (
        !Number.isInteger(data.cursor) ||
        data.cursor < 0 ||
        data.cursor > max ||
        !Array.isArray(data.checked) ||
        !data.checked.every((key) => typeof key === 'string' && key.length < 180) ||
        !Array.isArray(data.totals) ||
        !data.totals.every((n) => Number.isSafeInteger(n) && n >= 0)
      )
        return send(422, {});
      const next = {
        revision: data.revision + 1,
        cursor: data.cursor,
        checked: [...new Set(data.checked)],
        ultimate: data.ultimate === true,
        totals: data.totals,
      };
      checkpoint(file, next);
      current = next;
      return send(200, next);
    }
    const name = decodeURIComponent(url.pathname).slice(1) || 'index.html';
    const target = path.resolve(root, name);
    const mime = types[path.extname(name)];
    if (
      !mime ||
      !target.startsWith(root + path.sep) ||
      !['HEAD', 'GET'].includes(req.method) ||
      !fs.existsSync(target) ||
      !fs.realpathSync(target).startsWith(root + path.sep) ||
      !fs.statSync(target).isFile()
    )
      return send(404, {});
    res.writeHead(200, {
      'content-type': mime,
      'cache-control': name.startsWith('tiles/') ? 'public, max-age=604800' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(target)
      .on('error', () => res.destroy())
      .pipe(res);
  } catch (e) {
    send(e instanceof SyntaxError ? 400 : 500, { error: 'Falha ao ler ou gravar dados.' });
  }
}
if (process.argv[1] === import.meta.filename)
  http.createServer(handler).listen(Number(process.env.PORT) || 8080, process.env.HOST || '0.0.0.0');
