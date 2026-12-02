export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/demo-users') return serveAsset(request);
    if (request.method !== 'POST') return new Response(null, {status:405, headers:{Allow:'POST'}});
    if (request.headers.get('Origin') !== url.origin) return new Response(null,{status:403});
    const id = request.headers.get('X-Demo-ID') || '';
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) return new Response(null,{status:400});
    await env.DB.prepare('INSERT INTO demo_users (participant_id) VALUES (?) ON CONFLICT(participant_id) DO NOTHING').bind(id.toLowerCase()).run();
    return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
};
