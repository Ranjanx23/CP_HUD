import app from '../src/server.js';

export default async function handler(req: any, res: any) {
  await app.ready();

  try {
    const headers = { ...(req.headers || {}) };
    delete headers['content-length'];
    delete headers['transfer-encoding'];
    delete headers.connection;
    delete headers.host;

    let payload = req.body;
    if (payload !== undefined && payload !== null && typeof payload === 'object' && !Buffer.isBuffer(payload) && !(payload instanceof Uint8Array)) {
      payload = JSON.stringify(payload);
    }

    const result = await app.inject({
      method: req.method || 'GET',
      url: req.url || '/',
      headers,
      payload,
    });

    res.statusCode = result.statusCode;
    for (const [name, value] of Object.entries(result.headers)) {
      if (value !== undefined) res.setHeader(name, value as string | string[]);
    }
    res.end(result.rawPayload);
  } catch (error) {
    console.error('Vercel/Fastify bridge failed', error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify({ error: 'internal_error' }));
  }
}
