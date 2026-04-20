const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');
const { getJobById, updateJobDetail } = require('./database');

const insecureAgent = new https.Agent({ rejectUnauthorized: false });

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
};

// ============================================================
// Main: Scrape job detail by ID
// ============================================================
async function scrapeJobDetail(jobId) {
  const job = getJobById(jobId);
  if (!job) throw new Error('Job not found');

  // If already scraped and less than 24h old, return cached
  if (job.full_content && job.detail_scraped_at) {
    const scraped = new Date(job.detail_scraped_at + 'Z');
    const hoursSince = (Date.now() - scraped.getTime()) / 3600000;
    if (hoursSince < 24) {
      console.log(`[Detail] Job ${jobId} already scraped ${hoursSince.toFixed(1)}h ago, using cache`);
      return job;
    }
  }

  console.log(`[Detail] Scraping detail for job ${jobId}: ${job.detail_url}`);

  try {
    const detail = await fetchDetailPage(job.detail_url, job.source);
    updateJobDetail(jobId, detail);

    // Return updated job
    return { ...job, ...detail, detail_scraped_at: new Date().toISOString() };
  } catch (err) {
    console.error(`[Detail] Error scraping ${job.detail_url}:`, err.message);
    // Return job with error info
    return {
      ...job,
      full_content: job.full_content || `<p class="scrape-error">Không thể tải nội dung chi tiết từ trang gốc. <a href="${job.detail_url}" target="_blank">Xem trên trang gốc →</a></p>`,
    };
  }
}

// ============================================================
// Fetch and parse detail page based on source
// ============================================================
async function fetchDetailPage(url, source) {
  const config = {
    timeout: 20000,
    headers: { ...HEADERS },
  };

  // CareerBuilder needs SSL bypass
  if (source === 'CareerBuilder') {
    config.httpsAgent = insecureAgent;
  }

  const res = await axios.get(url, config);
  const html = res.data;
  const $ = cheerio.load(html);

  switch (source) {
    case 'ViecLam24h':
      return parseViecLam24h($, html);
    case 'TimViecNhanh':
      return parseTimViecNhanh($, html);
    case 'CareerViet':
      return parseCareerViet($);
    case 'CareerBuilder':
      return parseCareerBuilder($);
    case 'TopCV':
      return parseTopCV($);
    case 'VietnamWorks':
      return parseVietnamWorks($);
    default:
      return parseGeneric($);
  }
}

// ============================================================
// ViecLam24h Detail Parser (Next.js)
// ============================================================
function parseViecLam24h($, html) {
  // Try __NEXT_DATA__ first
  const nextData = $('script#__NEXT_DATA__').html();
  if (nextData) {
    try {
      const parsed = JSON.parse(nextData);
      const jobDetail = parsed?.props?.initialState?.api?.getJobDetail?.data ||
                        parsed?.props?.initialState?.api?.jobDetail?.data || {};

      const desc = jobDetail.job_description || jobDetail.description || '';
      const req = jobDetail.job_requirement || jobDetail.requirement || '';
      const benefits = jobDetail.job_benefit || jobDetail.benefit || '';
      const contact = jobDetail.contact_name || '';
      const contactAddr = jobDetail.contact_address || '';
      const contactMethod = jobDetail.contact_method || '';

      return {
        full_content: cleanHtml(desc),
        full_requirements: cleanHtml(req),
        full_benefits: cleanHtml(benefits),
        contact_info: buildContactInfo(contact, contactAddr, contactMethod),
      };
    } catch (e) {
      console.log('[Detail] ViecLam24h __NEXT_DATA__ parse failed, using HTML');
    }
  }

  // Fallback: HTML parsing
  return {
    full_content: extractSection($, ['.job-description', '.job-detail-content', '[class*="description"]', '.detail-row']),
    full_requirements: extractSection($, ['.job-requirement', '[class*="requirement"]']),
    full_benefits: extractSection($, ['.job-benefit', '[class*="benefit"]']),
    contact_info: extractSection($, ['.job-contact', '.contact-info', '[class*="contact"]']),
  };
}

// ============================================================
// TimViecNhanh Detail Parser (same system as ViecLam24h)
// ============================================================
function parseTimViecNhanh($, html) {
  return parseViecLam24h($, html);
}

// ============================================================
// CareerViet Detail Parser
// ============================================================
function parseCareerViet($) {
  return {
    full_content: extractSection($, ['.job-detail-content', '.detail-row .content', '.job-description', '#tab-1']),
    full_requirements: extractSection($, ['.job-detail-requirement', '.requirement-content']),
    full_benefits: extractSection($, ['.welfare-content', '.benefit-content', '.job-detail-benefit']),
    contact_info: extractSection($, ['.job-detail-contact', '.contact-info', '.box-company-info']),
  };
}

// ============================================================
// CareerBuilder Detail Parser
// ============================================================
function parseCareerBuilder($) {
  return {
    full_content: extractSection($, ['.detail-row .content', '.job-detail-content', '.full-content', '#JobDetail']),
    full_requirements: extractSection($, ['.detail-row .requirement', '.job-requirement']),
    full_benefits: extractSection($, ['.detail-row .benefit', '.job-benefit']),
    contact_info: extractSection($, ['.detail-row .contact', '.job-contact', '.box-company']),
  };
}

// ============================================================
// TopCV Detail Parser
// ============================================================
function parseTopCV($) {
  return {
    full_content: extractSection($, ['.job-description__item--content', '.job-detail__information-detail', '#JobDescription']),
    full_requirements: extractSection($, ['.job-description__item--content:nth-child(2)', '#JobRequirement']),
    full_benefits: extractSection($, ['.job-description__item--content:nth-child(3)', '#JobBenefit', '.welfare']),
    contact_info: extractSection($, ['.job-detail__company', '.company-info']),
  };
}

// ============================================================
// VietnamWorks Detail Parser
// ============================================================
function parseVietnamWorks($) {
  return {
    full_content: extractSection($, ['.job-description', '.detail-content', '[class*="Description"]']),
    full_requirements: extractSection($, ['[class*="Requirement"]', '.requirement']),
    full_benefits: extractSection($, ['[class*="Benefit"]', '.benefit']),
    contact_info: extractSection($, ['[class*="Company"]', '.company-info']),
  };
}

// ============================================================
// Generic Parser (fallback)
// ============================================================
function parseGeneric($) {
  // Try common selectors
  const mainContent = $('main, article, .content, .detail, .job-detail, #content').first();

  // Remove unwanted elements
  mainContent.find('script, style, nav, header, footer, .sidebar, .ads, .banner, .related-jobs, .share').remove();

  return {
    full_content: mainContent.html() ? cleanHtml(mainContent.html()) : '',
    full_requirements: '',
    full_benefits: '',
    contact_info: '',
  };
}

// ============================================================
// Helpers
// ============================================================
function extractSection($, selectors) {
  for (const sel of selectors) {
    const el = $(sel).first();
    if (el.length > 0) {
      const html = el.html();
      if (html && html.trim().length > 10) {
        return cleanHtml(html);
      }
    }
  }
  return '';
}

function cleanHtml(html) {
  if (!html) return '';

  // Remove script/style tags entirely
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[\s\S]*?<\/style>/gi, '');

  // Remove inline event handlers
  html = html.replace(/\s(on\w+)="[^"]*"/gi, '');
  html = html.replace(/\s(on\w+)='[^']*'/gi, '');

  // Remove data attributes (keep text/structure)
  html = html.replace(/\sdata-[\w-]+="[^"]*"/gi, '');

  // Clean up excessive whitespace
  html = html.replace(/\n\s*\n\s*\n/g, '\n\n');

  return html.trim();
}

function buildContactInfo(name, address, method) {
  const parts = [];
  if (name) parts.push(`<strong>Liên hệ:</strong> ${name}`);
  if (address) parts.push(`<strong>Địa chỉ:</strong> ${address}`);
  if (method) parts.push(`<strong>Hình thức:</strong> ${method}`);
  return parts.join('<br>');
}

module.exports = { scrapeJobDetail };
