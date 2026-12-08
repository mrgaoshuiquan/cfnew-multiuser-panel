import { handleApp } from '../app.mjs';

const maxBodyBytes = 1048576;

function respond(response, method) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  return new Response(method === 'HEAD' ? null : response.body, { status: response.status, headers });
}

export async function handleVercelRequest(request) {
  try {
    if (!['GET', 'HEAD'].includes(request.method) && request.body) {
      const chunks = []; let size = 0;
      const reader = request.body.getReader();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBodyBytes) {
          await reader.cancel();
          return respond(Response.json({ success: false, message: '请求过大（上限 1 MiB）' }, { status: 413 }), request.method);
        }
        chunks.push(value);
      }
      request = new Request(request, { body: Buffer.concat(chunks), duplex: 'half' });
    }
    return respond(await handleApp(request), request.method);
  } catch {
    return respond(Response.json({ success: false, message: '服务暂时不可用，请稍后重试' }, { status: 500 }), request.method);
  }
}

export default { fetch: handleVercelRequest };
