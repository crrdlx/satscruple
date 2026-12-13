// Redis helper. Works with either connection style Vercel's Redis integrations provide:
//  - REDIS_URL (standard rediss:// connection string), via the "redis" package
//  - KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_*), via plain fetch
const restUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const restToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const tcpUrl = process.env.REDIS_URL;

export const configured = Boolean((restUrl && restToken) || tcpUrl);

let client;
async function tcp() {
  if (!client) {
    const { createClient } = await import('redis');
    client = createClient({ url: tcpUrl, socket: { connectTimeout: 5000 } });
    client.on('error', () => {});
  }
  if (!client.isOpen) await client.connect();
  return client;
}

export async function redis(command) {
  if (restUrl && restToken) {
    const r = await fetch(restUrl, {
      method: 'POST',
      headers: { authorization: `Bearer ${restToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(command)
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(j.error || 'redis HTTP ' + r.status);
    return j.result;
  }
  const c = await tcp();
  return c.sendCommand(command.map(String));
}