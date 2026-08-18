const https = require('https');

function httpGet(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error('Invalid JSON')); }
      });
    }).on('error', reject);
  });
}

// Provider A: ip-api.com (free, no key)
async function providerA(ip) {
  const data = await httpGet(`http://ip-api.com/json/${ip}?fields=status,country,city`);
  if (data.status !== 'success') throw new Error('ip-api failed');
  return { country: data.country, city: data.city, provider: 'ip-api.com' };
}

// Provider B: ipapi.co (free, no key)
async function providerB(ip) {
  const data = await httpGet(`https://ipapi.co/${ip}/json/`);
  if (data.error) throw new Error('ipapi.co failed');
  return { country: data.country_name, city: data.city, provider: 'ipapi.co' };
}

async function getGeoData(ip) {
  // Skip for localhost
  if (!ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168')) {
    return { country: null, city: null, provider: 'skipped-local' };
  }

  try {
    console.log(`[GEO] Trying provider A for ${ip}`);
    return await providerA(ip);
  } catch (err) {
    console.warn(`[GEO] Provider A failed: ${err.message}, trying B`);
    try {
      return await providerB(ip);
    } catch (err2) {
      console.warn(`[GEO] Provider B failed: ${err2.message}, storing without geo`);
      return { country: null, city: null, provider: 'none' };
    }
  }
}

module.exports = { getGeoData };
