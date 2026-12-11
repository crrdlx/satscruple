// satscruple: BTC/USD spot price for the approximate dollar figures.
// Keyless sources first. CryptoCompare now requires a key: set CRYPTOCOMPARE_KEY
// in Vercel (Settings > Environment Variables) to include it. Cached 60s at the edge.
const ccKey = process.env.CRYPTOCOMPARE_KEY;
const sources = [
  ['https://mempool.space/api/v1/prices', d => d.USD],
  ['https://api.coinbase.com/v2/prices/BTC-USD/spot', d => d.data.amount],
  ['https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd', d => d.bitcoin.usd],
  ...(ccKey ? [[`https://min-api.cryptocompare.com/data/price?fsym=BTC&tsyms=USD&api_key=${ccKey}`, d => d.USD]] : [])
];

export async function GET() {
  for (const [url, pick] of sources) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' } });
      if (!r.ok) continue;
      const usd = parseFloat(pick(await r.json()));
      if (usd > 0) {
        return Response.json(
          { usd, source: new URL(url).hostname, time: new Date().toISOString() },
          { headers: { 'cache-control': 'public, s-maxage=60, stale-while-revalidate=300', 'access-control-allow-origin': '*' } }
        );
      }
    } catch { /* try the next source */ }
  }
  return Response.json({ error: 'BTC price unavailable' }, { status: 502 });
}
