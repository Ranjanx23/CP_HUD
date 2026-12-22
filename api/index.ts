import app from '../src/server.js';

export default async function handler(req: any, res: any) {
  await app.ready();

  try {
    const result = await app.inject({
      method: req.method || 'GET',
      url: req.url || '/',
      headers: req.headers || {},
      payload: req.body,
    });

    res.statusCode = result.statusCode;
    for (const [name, value] of Object.entries(result.headers)) {
      if (value !== undefined) res.setHeader(name, value as string | string[]);
    }
    res.end(result.rawPayload);
  } catch (error) {
    req.log?.error?.({ err: error }, 'vercel request handler failed');
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify({ error: 'internal_error' }));
  }
}
