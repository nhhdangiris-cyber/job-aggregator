const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');
const { upsertJobs, logScrape } = require('./database');

// Helper: delay
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// Agent to bypass SSL errors
const insecureAgent = new https.Agent({ rejectUnauthorized: false });

// Common headers
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
  'Accept-Encoding': 'gzip, deflate, br',
  'Sec-Ch-Ua': '"Chromium";v="131", "Not_A Brand";v="24"',
  'Sec-Ch-Ua-Mobile': '?0',
  'Sec-Ch-Ua-Platform': '"Windows"',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1',
};

// Helper: safe request with retry
async function safeFetch(url, options = {}) {
  const retries = options.retries || 2;
  for (let i = 0; i <= retries; i++) {
    try {
      const config = {
        timeout: 20000,
        headers: { ...BROWSER_HEADERS, ...(options.headers || {}) },
        ...(options.httpsAgent ? { httpsAgent: options.httpsAgent } : {}),
      };
      const res = await axios.get(url, config);
      return res.data;
    } catch (err) {
      if (i === retries) throw err;
      await delay(2000 * (i + 1));
    }
  }
}

// Province ID to name mapping for ViecLam24h
const PROVINCE_MAP = {
  73: 'Hà Nội', 119: 'Bình Dương', 122: 'TP.HCM', 121: 'Bà Rịa - Vũng Tàu',
  120: 'Đồng Nai', 74: 'Hải Phòng', 75: 'Hải Dương', 84: 'Bắc Ninh',
  90: 'Đà Nẵng', 92: 'Quảng Nam', 91: 'Quảng Ngãi', 76: 'Hưng Yên',
  77: 'Thái Bình', 78: 'Nam Định', 79: 'Ninh Bình', 80: 'Hà Nam',
  81: 'Vĩnh Phúc', 82: 'Phú Thọ', 83: 'Thái Nguyên', 85: 'Bắc Giang',
  86: 'Thanh Hóa', 87: 'Nghệ An', 88: 'Hà Tĩnh', 89: 'Quảng Bình',
  93: 'Bình Định', 94: 'Phú Yên', 95: 'Khánh Hòa', 96: 'Gia Lai',
  97: 'Đắk Lắk', 98: 'Lâm Đồng', 99: 'Bình Thuận', 100: 'Ninh Thuận',
  101: 'Kon Tum', 102: 'Đắk Nông', 103: 'Quảng Trị', 104: 'Thừa Thiên Huế',
  105: 'Long An', 106: 'Tiền Giang', 107: 'Bến Tre', 108: 'Vĩnh Long',
  109: 'Trà Vinh', 110: 'Cần Thơ', 111: 'Sóc Trăng', 112: 'An Giang',
  113: 'Kiên Giang', 114: 'Bạc Liêu', 115: 'Cà Mau', 116: 'Hậu Giang',
  117: 'Tây Ninh', 118: 'Đồng Tháp', 123: 'Quảng Ninh', 124: 'Lào Cai',
  125: 'Yên Bái', 126: 'Điện Biên', 127: 'Lai Châu', 128: 'Sơn La',
  129: 'Hòa Bình', 130: 'Tuyên Quang', 131: 'Hà Giang', 132: 'Cao Bằng',
  133: 'Bắc Kạn', 134: 'Lạng Sơn', 136: 'Toàn quốc',
};

// ============================================================
// 1. ViecLam24h Scraper (__NEXT_DATA__ API - chính xác 100%)
// ============================================================
async function scrapeViecLam24h(pages = 3) {
  const jobs = [];
  const source = 'ViecLam24h';
  console.log(`[${source}] Starting scrape...`);

  try {
    for (let page = 1; page <= pages; page++) {
      const url = page === 1
        ? 'https://vieclam24h.vn/tim-kiem-viec-lam-nhanh'
        : `https://vieclam24h.vn/tim-kiem-viec-lam-nhanh?page=${page}`;
      console.log(`[${source}] Fetching page ${page}: ${url}`);

      try {
        const html = await safeFetch(url);
        const $ = cheerio.load(html);
        const nextData = $('script#__NEXT_DATA__').html();

        if (nextData) {
          const parsed = JSON.parse(nextData);
          const jobListData = parsed?.props?.initialState?.api?.getJobList?.data;
          const items = jobListData?.items || [];

          console.log(`[${source}] Found ${items.length} jobs via __NEXT_DATA__ on page ${page}`);

          items.forEach((job) => {
            const title = job.title || '';
            const slug = job.title_slug || '';
            const id = job.id || '';
            const employer = job.employer_info || {};
            const company = employer.name || '';
            const companyLogo = employer.logo_url || employer.logo || '';

            // Build location from province_ids
            const provinceIds = job.province_ids || [];
            const locationParts = provinceIds.map(pid => PROVINCE_MAP[pid] || `Tỉnh ${pid}`);
            const location = [...new Set(locationParts)].join(', ');

            // Build salary from min/max (salary_range is numeric code, not text)
            let salary = 'Thỏa thuận';
            if (job.salary_min && job.salary_max) {
              const minM = Math.round(job.salary_min / 1000000);
              const maxM = Math.round(job.salary_max / 1000000);
              if (minM > 0 && maxM > 0) {
                salary = `${minM} - ${maxM} triệu`;
              } else if (maxM > 0) {
                salary = `Lên tới ${maxM} triệu`;
              } else if (minM > 0) {
                salary = `Từ ${minM} triệu`;
              }
            }

            // Build detail URL
            const occupationIds = job.occupation_ids_main || [];
            const categorySlug = getCategorySlug(occupationIds[0]);
            const detailUrl = `https://vieclam24h.vn/${categorySlug}/${slug}-c${occupationIds[0] || 0}p${provinceIds[0] || 0}id${id}.html`;

            // Deadline
            const remainingDays = job.remaining_apply_day;
            const deadline = remainingDays ? `Còn ${remainingDays} ngày` : '';

            if (title) {
              jobs.push({
                source,
                source_url: 'https://vieclam24h.vn',
                title,
                company,
                location,
                salary,
                deadline,
                description: (job.job_requirement || '').replace(/<[^>]*>/g, '').substring(0, 300),
                detail_url: detailUrl,
                logo_url: companyLogo,
                tags: '',
                experience: job.experience_range ? `${job.experience_range}` : '',
                job_type: job.working_method || '',
              });
            }
          });
        }
      } catch (pageErr) {
        console.log(`[${source}] Page ${page} error: ${pageErr.message}`);
      }

      await delay(1500);
    }

    if (jobs.length > 0) upsertJobs(jobs);
    logScrape(source, jobs.length > 0 ? 'success' : 'empty', jobs.length);
    console.log(`[${source}] Done! Scraped ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`[${source}] Error:`, err.message);
    logScrape(source, 'error', 0, err.message);
  }

  return jobs;
}

// ============================================================
// 2. TimViecNhanh Scraper (__NEXT_DATA__ - different structure)
// TimViecNhanh homepage uses jobsPremiumVl24h + jobsPremiumVl24hAttractive
// instead of getJobList
// ============================================================
async function scrapeTimViecNhanh(pages = 1) {
  const jobs = [];
  const source = 'TimViecNhanh';
  console.log(`[${source}] Starting scrape...`);

  try {
    // TimViecNhanh homepage loads all premium+attractive jobs at once
    // No pagination needed - single page has 500+ jobs
    const url = 'https://www.timviecnhanh.com/tim-kiem-viec-lam-nhanh';
    console.log(`[${source}] Fetching: ${url}`);

    try {
      const html = await safeFetch(url);
      const $ = cheerio.load(html);
      const nextData = $('script#__NEXT_DATA__').html();

      if (nextData) {
        const parsed = JSON.parse(nextData);
        const api = parsed?.props?.initialState?.api || {};
        
        // Collect jobs from both sources
        const allJobItems = [];
        
        // Source 1: jobsPremiumVl24h (object with numeric keys)
        const premium = api.jobsPremiumVl24h?.data;
        if (premium && typeof premium === 'object') {
          const premiumItems = Object.values(premium).filter(v => v && typeof v === 'object' && v.id);
          console.log(`[${source}] Found ${premiumItems.length} premium jobs`);
          allJobItems.push(...premiumItems);
        }
        
        // Source 2: jobsPremiumVl24hAttractive (object with numeric keys)
        const attractive = api.jobsPremiumVl24hAttractive?.data;
        if (attractive && typeof attractive === 'object') {
          const attractiveItems = Object.values(attractive).filter(v => v && typeof v === 'object' && v.id);
          console.log(`[${source}] Found ${attractiveItems.length} attractive jobs`);
          allJobItems.push(...attractiveItems);
        }

        // Deduplicate by id
        const seen = new Set();
        const uniqueItems = allJobItems.filter(job => {
          if (seen.has(job.id)) return false;
          seen.add(job.id);
          return true;
        });

        console.log(`[${source}] Total unique jobs: ${uniqueItems.length}`);

        uniqueItems.forEach((job) => {
          const title = job.title || '';
          const slug = job.title_slug || '';
          const id = job.id || '';
          const employer = job.employer_info || {};
          const company = employer.name || '';
          const companyLogo = employer.logo || '';

          const provinceIds = job.province_ids || [];
          const locationParts = provinceIds.map(pid => PROVINCE_MAP[pid] || `Tỉnh ${pid}`);
          const location = [...new Set(locationParts)].join(', ');

          let salary = 'Thỏa thuận';
          if (job.salary_min && job.salary_max) {
            const minM = Math.round(job.salary_min / 1000000);
            const maxM = Math.round(job.salary_max / 1000000);
            if (minM > 0 && maxM > 0) {
              salary = `${minM} - ${maxM} triệu`;
            } else if (maxM > 0) {
              salary = `Lên tới ${maxM} triệu`;
            } else if (minM > 0) {
              salary = `Từ ${minM} triệu`;
            }
          }

          const occupationIds = job.occupation_ids_main || [];
          const categorySlug = getCategorySlug(occupationIds[0]);
          const detailUrl = `https://www.timviecnhanh.com/${categorySlug}/${slug}-c${occupationIds[0] || 0}p${provinceIds[0] || 0}id${id}.html`;

          const expired = job.resume_apply_expired;
          let deadline = '';
          if (expired) {
            const expDate = new Date(expired);
            const now = new Date();
            const diffDays = Math.ceil((expDate - now) / (1000 * 60 * 60 * 24));
            if (diffDays > 0) deadline = `Còn ${diffDays} ngày`;
          }

          if (title) {
            jobs.push({
              source,
              source_url: 'https://www.timviecnhanh.com',
              title,
              company,
              location,
              salary,
              deadline,
              description: '',
              detail_url: detailUrl,
              logo_url: companyLogo,
              tags: '',
              experience: job.experience_range ? `${job.experience_range}` : '',
              job_type: '',
            });
          }
        });
      }
    } catch (pageErr) {
      console.log(`[${source}] Error: ${pageErr.message}`);
    }

    if (jobs.length > 0) upsertJobs(jobs);
    logScrape(source, jobs.length > 0 ? 'success' : 'empty', jobs.length);
    console.log(`[${source}] Done! Scraped ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`[${source}] Error:`, err.message);
    logScrape(source, 'error', 0, err.message);
  }

  return jobs;
}

// ============================================================
// 3. TopCV Scraper (enhanced bypass)
// ============================================================
async function scrapeTopCV(pages = 3) {
  const jobs = [];
  const source = 'TopCV';
  console.log(`[${source}] Starting scrape...`);

  try {
    for (let page = 1; page <= pages; page++) {
      const url = `https://www.topcv.vn/viec-lam-moi-nhat?page=${page}`;
      console.log(`[${source}] Fetching page ${page}: ${url}`);

      try {
        const html = await safeFetch(url, {
          headers: {
            'Referer': 'https://www.topcv.vn/',
            'Cookie': '_gcl_au=1.1.1; _ga=GA1.1.1; _gid=GA1.2.1',
          },
        });
        const $ = cheerio.load(html);

        // TopCV can use different layouts
        const jobCards = $('.job-item-search-result, .job-item-2, .job-item, [class*="job-item"]');
        console.log(`[${source}] Found ${jobCards.length} job cards on page ${page}`);

        jobCards.each((_, el) => {
          const $el = $(el);
          const titleEl = $el.find('h3.title a, h3 a, .title a, a.title').first();
          const title = (titleEl.attr('title') || titleEl.text()).trim();
          const detail_url = titleEl.attr('href') || '';
          const company = $el.find('.company-name a, .employer-name, [class*="company"]').first().text().trim();
          const salary = $el.find('.label-salary, .salary, [class*="salary"]').first().text().trim();
          const location = $el.find('.label-content .address, [class*="location"], [class*="address"]').first().text().trim();
          const logo = $el.find('img').first().attr('data-src') || $el.find('img').first().attr('src') || '';

          if (title && detail_url && title.length > 3) {
            jobs.push({
              source,
              source_url: 'https://www.topcv.vn',
              title,
              company,
              location,
              salary: salary || 'Thỏa thuận',
              deadline: '',
              description: '',
              detail_url: detail_url.startsWith('http') ? detail_url : `https://www.topcv.vn${detail_url}`,
              logo_url: logo,
              tags: '',
              experience: '',
              job_type: '',
            });
          }
        });
      } catch (pageErr) {
        console.log(`[${source}] Page ${page} error: ${pageErr.message}`);
      }

      await delay(2000);
    }

    if (jobs.length > 0) upsertJobs(jobs);
    logScrape(source, jobs.length > 0 ? 'success' : 'blocked', jobs.length, jobs.length === 0 ? 'Site blocks automated requests' : null);
    console.log(`[${source}] Done! Scraped ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`[${source}] Error:`, err.message);
    logScrape(source, 'error', 0, err.message);
  }

  return jobs;
}

// ============================================================
// 4. VietnamWorks Scraper
// ============================================================
async function scrapeVietnamWorks(pages = 3) {
  const jobs = [];
  const source = 'VietnamWorks';
  console.log(`[${source}] Starting scrape...`);

  try {
    for (let page = 1; page <= pages; page++) {
      const url = `https://www.vietnamworks.com/viec-lam?page=${page}`;
      console.log(`[${source}] Fetching page ${page}: ${url}`);

      try {
        const html = await safeFetch(url, {
          headers: {
            'Referer': 'https://www.vietnamworks.com/',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
        });
        const $ = cheerio.load(html);

        // Try __NEXT_DATA__ (if VietnamWorks uses Next.js)
        const nextData = $('script#__NEXT_DATA__').html();
        if (nextData) {
          try {
            const parsed = JSON.parse(nextData);
            // Explore all possible locations
            const locations = [
              parsed?.props?.initialState?.api?.getJobList?.data?.items,
              parsed?.props?.pageProps?.jobs,
              parsed?.props?.pageProps?.data?.jobs,
              parsed?.props?.pageProps?.initialData?.jobs,
            ];
            for (const jobList of locations) {
              if (Array.isArray(jobList) && jobList.length > 0) {
                console.log(`[${source}] Found ${jobList.length} jobs via __NEXT_DATA__`);
                jobList.forEach((job) => {
                  const title = job.title || job.jobTitle || '';
                  if (title) {
                    jobs.push({
                      source,
                      source_url: 'https://www.vietnamworks.com',
                      title,
                      company: job.company?.name || job.companyName || '',
                      location: Array.isArray(job.locations) ? job.locations.map(l => l.name || l).join(', ') : (job.location || ''),
                      salary: job.salaryRange || job.salary || 'Thỏa thuận',
                      deadline: job.expiredDate || '',
                      description: job.shortDescription || '',
                      detail_url: job.url || (job.slug ? `https://www.vietnamworks.com/${job.slug}` : ''),
                      logo_url: job.company?.logo || '',
                      tags: '',
                      experience: job.experience || '',
                      job_type: job.jobType || '',
                    });
                  }
                });
                break;
              }
            }
          } catch (e) {
            console.log(`[${source}] __NEXT_DATA__ parse error`);
          }
        }

        // Fallback: HTML parsing
        if (jobs.length === 0) {
          $('[class*="job-item"], [class*="JobItem"], .search-result-item, [data-cy*="job"], [class*="job_item"]').each((_, el) => {
            const $el = $(el);
            const titleEl = $el.find('a[href*="/viec-lam"], a[href*="/job"], h3 a, h2 a, .job-title a').first();
            const title = (titleEl.attr('title') || titleEl.text()).trim();
            const href = titleEl.attr('href') || '';

            if (title && title.length > 3 && href) {
              jobs.push({
                source,
                source_url: 'https://www.vietnamworks.com',
                title,
                company: $el.find('[class*="company"], [class*="Company"]').first().text().trim(),
                location: $el.find('[class*="location"], [class*="Location"], [class*="city"]').first().text().trim(),
                salary: $el.find('[class*="salary"], [class*="Salary"]').first().text().trim() || 'Thỏa thuận',
                deadline: '',
                description: '',
                detail_url: href.startsWith('http') ? href : `https://www.vietnamworks.com${href}`,
                logo_url: $el.find('img').first().attr('src') || '',
                tags: '',
                experience: '',
                job_type: '',
              });
            }
          });
          console.log(`[${source}] Found ${jobs.length} via HTML on page ${page}`);
        }
      } catch (pageErr) {
        console.log(`[${source}] Page ${page} error: ${pageErr.message}`);
      }

      await delay(2000);
    }

    if (jobs.length > 0) upsertJobs(jobs);
    logScrape(source, jobs.length > 0 ? 'success' : 'empty', jobs.length);
    console.log(`[${source}] Done! Scraped ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`[${source}] Error:`, err.message);
    logScrape(source, 'error', 0, err.message);
  }

  return jobs;
}

// ============================================================
// 5. CareerBuilder Scraper (SSL bypass)
// ============================================================
async function scrapeCareerBuilder(pages = 3) {
  const jobs = [];
  const source = 'CareerBuilder';
  console.log(`[${source}] Starting scrape...`);

  try {
    for (let page = 1; page <= pages; page++) {
      const url = `https://careerbuilder.vn/viec-lam/tat-ca-viec-lam-trang-${page}-vi.html`;
      console.log(`[${source}] Fetching page ${page}: ${url}`);

      try {
        const html = await safeFetch(url, {
          httpsAgent: insecureAgent,
          headers: { 'Referer': 'https://careerbuilder.vn/' },
        });
        const $ = cheerio.load(html);

        const jobCards = $('.job-item, .figure-list-item, .job-list-default .list-item, .main-job-item');
        console.log(`[${source}] Found ${jobCards.length} job cards on page ${page}`);

        jobCards.each((_, el) => {
          const $el = $(el);
          const titleEl = $el.find('a.job_link, .title a, h3 a, a[href*="/vi-tri/"]').first();
          const title = (titleEl.attr('title') || titleEl.text()).trim();
          const href = titleEl.attr('href') || '';
          const company = $el.find('.company-name a, .company-name, [class*="company"]').first().text().trim();
          const salary = $el.find('.salary, .lbl-salary, [class*="salary"]').first().text().trim();
          const location = $el.find('.city, .location, [class*="location"], [class*="city"]').first().text().trim();
          const deadline = $el.find('.deadline, .time, [class*="deadline"]').first().text().trim();
          const logo = $el.find('img').first().attr('data-src') || $el.find('img').first().attr('src') || '';

          if (title && href && title.length > 3) {
            jobs.push({
              source,
              source_url: 'https://careerbuilder.vn',
              title,
              company,
              location,
              salary: salary || 'Thỏa thuận',
              deadline,
              description: '',
              detail_url: href.startsWith('http') ? href : `https://careerbuilder.vn${href}`,
              logo_url: logo,
              tags: '',
              experience: '',
              job_type: '',
            });
          }
        });
      } catch (pageErr) {
        console.log(`[${source}] Page ${page} error: ${pageErr.message}`);
      }

      await delay(1500);
    }

    if (jobs.length > 0) upsertJobs(jobs);
    logScrape(source, jobs.length > 0 ? 'success' : 'empty', jobs.length);
    console.log(`[${source}] Done! Scraped ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`[${source}] Error:`, err.message);
    logScrape(source, 'error', 0, err.message);
  }

  return jobs;
}

// ============================================================
// 6. CareerViet Scraper (working perfectly)
// ============================================================
async function scrapeCareerViet(pages = 3) {
  const jobs = [];
  const source = 'CareerViet';
  console.log(`[${source}] Starting scrape...`);

  try {
    for (let page = 1; page <= pages; page++) {
      const url = `https://careerviet.vn/viec-lam/tat-ca-viec-lam-trang-${page}-vi.html`;
      console.log(`[${source}] Fetching page ${page}: ${url}`);

      try {
        const html = await safeFetch(url);
        const $ = cheerio.load(html);

        const jobCards = $('.job-item, .figure-list-item, .job-list-default .list-item');
        console.log(`[${source}] Found ${jobCards.length} job cards on page ${page}`);

        jobCards.each((_, el) => {
          const $el = $(el);
          const titleEl = $el.find('a.job_link, .title a, h3 a, a[href*="/viec-lam/"]').first();
          const title = (titleEl.attr('title') || titleEl.text()).trim();
          const href = titleEl.attr('href') || '';
          const company = $el.find('.company-name a, .company-name, [class*="company"]').first().text().trim();
          const salary = $el.find('.salary, .lbl-salary, [class*="salary"]').first().text().trim();
          const location = $el.find('.city, .location, [class*="location"], [class*="city"]').first().text().trim();
          const deadline = $el.find('.deadline, .time, [class*="deadline"]').first().text().trim();
          const logo = $el.find('img').first().attr('data-src') || $el.find('img').first().attr('src') || '';

          if (title && href && title.length > 3) {
            jobs.push({
              source,
              source_url: 'https://careerviet.vn',
              title,
              company,
              location,
              salary: salary || 'Thỏa thuận',
              deadline,
              description: '',
              detail_url: href.startsWith('http') ? href : `https://careerviet.vn${href}`,
              logo_url: logo,
              tags: '',
              experience: '',
              job_type: '',
            });
          }
        });
      } catch (pageErr) {
        console.log(`[${source}] Page ${page} error: ${pageErr.message}`);
      }

      await delay(1500);
    }

    if (jobs.length > 0) upsertJobs(jobs);
    logScrape(source, jobs.length > 0 ? 'success' : 'empty', jobs.length);
    console.log(`[${source}] Done! Scraped ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`[${source}] Error:`, err.message);
    logScrape(source, 'error', 0, err.message);
  }

  return jobs;
}

// ============================================================
// Helpers
// ============================================================

// Category slug mapping for ViecLam24h URLs
function getCategorySlug(occupationId) {
  const slugMap = {
    1: 'hanh-chinh-thu-ky', 2: 'an-ninh-bao-ve',
    3: 'thiet-ke-sang-tao-nghe-thuat', 4: 'kien-truc-thiet-ke-noi-ngoai-that',
    5: 'khach-san-nha-hang-du-lich', 6: 'ban-si-ban-le-quan-ly-cua-hang',
    7: 'it-phan-cung-mang', 8: 'it-phan-mem',
    9: 'san-xuat-lap-rap-che-bien', 10: 'van-hanh-bao-tri-bao-duong',
    11: 'nong-lam-ngu-nghiep', 12: 'marketing',
    13: 'ban-hang-kinh-doanh', 14: 'thu-mua-kho-van-chuoi-cung-ung',
    15: 'xuat-nhap-khau', 16: 'van-tai-lai-xe-giao-nhan',
    17: 'ke-toan', 18: 'tai-chinh-dau-tu-chung-khoan',
    19: 'ngan-hang', 20: 'khai-thac-nang-luong-khoang-san-dia-chat',
    21: 'y-te-cham-soc-suc-khoe', 22: 'nhan-su',
    23: 'bao-hiem', 24: 'thong-tin-truyen-thong-quang-cao',
    25: 'bien-phien-dich', 26: 'kiem-toan',
    27: 'luat-phap-ly', 28: 'giao-duc-dao-tao',
    29: 'bao-chi-truyen-hinh', 30: 'cham-soc-khach-hang',
    31: 'xay-dung', 32: 'moi-truong',
    33: 'tu-van', 34: 'khoa-hoc-ky-thuat',
    35: 'nghe-nghiep-khac', 36: 'phi-chinh-phu-phi-loi-nhuan',
    37: 'quan-ly-dieu-hanh', 38: 'thu-vien',
    39: 'freelancer', 40: 'bat-dong-san',
    41: 'dien-dien-tu-dien-lanh', 42: 'duoc-pham',
    43: 'may-mac-thoi-trang-da-giay',
  };
  return slugMap[occupationId] || 'viec-lam';
}

// Parse concatenated job text (fallback for non-__NEXT_DATA__ pages)
function parseJobText(text) {
  if (!text || text.length < 10) return {};

  const salaryMatch = text.match(/(\d+\s*-\s*\d+\s*triệu|\d+\s*triệu|Thoả thuận|Thỏa thuận)/i);
  const salary = salaryMatch ? salaryMatch[1].trim() : '';

  const locationKeywords = ['Hà Nội', 'TP.HCM', 'Đà Nẵng', 'Bình Dương', 'Đồng Nai', 'Hải Phòng', 'Cần Thơ', 'Bắc Ninh', 'Quảng Nam', 'Khánh Hòa', 'Long An', 'Bà Rịa - Vũng Tàu'];
  const foundLocs = locationKeywords.filter(l => text.includes(l));
  const location = [...new Set(foundLocs)].join(', ');

  const deadlineMatch = text.match(/(Còn \d+ ngày)/);
  const deadline = deadlineMatch ? deadlineMatch[1] : '';

  // Split title from company
  const companyMatch = text.match(/(Công Ty[^0-9]{5,60}?)(?:\d|Thoả|Thỏa|Hà Nội|TP\.)/i);
  let company = companyMatch ? companyMatch[1].trim() : '';
  let title = text;
  if (company) {
    const idx = text.indexOf(company);
    if (idx > 0) title = text.substring(0, idx).trim();
  }

  // Clean title
  if (salary) title = title.replace(salary, '').trim();
  for (const loc of foundLocs) title = title.replace(new RegExp(loc, 'g'), '').trim();
  title = title.replace(/HOT|Tin ưu tiên|Không cần CV|Còn \d+ ngày|Ngày hết hạn.*/g, '').trim();
  title = title.replace(/^[\s,-]+|[\s,-]+$/g, '').trim();

  return { title, company, salary, location, deadline };
}

// ============================================================
// Master scrape - run all scrapers in parallel
// ============================================================
async function scrapeAll(pages = 3) {
  console.log('=== Starting full scrape ===');
  const startTime = Date.now();

  const results = await Promise.allSettled([
    scrapeViecLam24h(pages),
    scrapeTimViecNhanh(pages),
    scrapeTopCV(pages),
    scrapeVietnamWorks(pages),
    scrapeCareerBuilder(pages),
    scrapeCareerViet(pages),
  ]);

  const summary = results.map((r, i) => {
    const names = ['ViecLam24h', 'TimViecNhanh', 'TopCV', 'VietnamWorks', 'CareerBuilder', 'CareerViet'];
    return {
      source: names[i],
      status: r.status,
      count: r.status === 'fulfilled' ? r.value.length : 0,
      error: r.status === 'rejected' ? r.reason?.message : null,
    };
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`=== Scrape complete in ${elapsed}s ===`);
  console.table(summary);

  return summary;
}

module.exports = {
  scrapeTopCV,
  scrapeVietnamWorks,
  scrapeCareerBuilder,
  scrapeTimViecNhanh,
  scrapeViecLam24h,
  scrapeCareerViet,
  scrapeAll,
};
