const axios = require('axios');
const cheerio = require('cheerio');

async function test() {
  const url = 'https://vieclam24h.vn/hanh-chinh-thu-ky/nhan-vien-operation-tro-ly-san-xuat-c1p122id200760489.html';
  console.log('Fetching:', url);
  const res = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  const $ = cheerio.load(res.data);
  
  const nd = $('script#__NEXT_DATA__').html();
  if (nd) {
    const parsed = JSON.parse(nd);
    const api = parsed?.props?.initialState?.api || {};
    console.log('API keys:', Object.keys(api));
    
    for (const k of Object.keys(api)) {
      const v = api[k];
      if (v && v.data && typeof v.data === 'object') {
        const dataKeys = Object.keys(v.data);
        console.log(`\napi.${k}.data keys:`, dataKeys.slice(0, 20));
        // Check for job description fields
        for (const dk of dataKeys) {
          if (dk.includes('desc') || dk.includes('req') || dk.includes('benefit') || dk.includes('content') || dk.includes('contact')) {
            const val = v.data[dk];
            if (typeof val === 'string' && val.length > 0) {
              console.log(`  ${dk}: ${val.substring(0, 200)}`);
            }
          }
        }
      }
    }
  } else {
    console.log('No __NEXT_DATA__');
    // Try HTML content
    const content = $('main, .job-detail, .detail-content, article').first().text().trim();
    console.log('Main content:', content.substring(0, 500));
  }
}

test().catch(e => console.error(e.message));
