const express = require('express');
const cors = require('cors');
const path = require('path');
const { getJobs, getJobById, getStats, initTables } = require('./database');
const { scrapeAll, scrapeTopCV, scrapeVietnamWorks, scrapeCareerBuilder, scrapeTimViecNhanh, scrapeViecLam24h, scrapeCareerViet } = require('./scraper');
const { scrapeJobDetail } = require('./detail-scraper');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize database
initTables();

// Track scraping status
let isScraping = false;
let lastScrapeResult = null;

// ============================================================
// API Routes
// ============================================================

// Get jobs with filtering, search, pagination
app.get('/api/jobs', (req, res) => {
  try {
    const { source, search, page = 1, limit = 20, location } = req.query;
    const result = getJobs({
      source,
      search,
      page: parseInt(page),
      limit: parseInt(limit),
      location,
    });
    res.json(result);
  } catch (err) {
    console.error('Error fetching jobs:', err);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Get single job by ID (basic info)
app.get('/api/jobs/:id', (req, res) => {
  try {
    const job = getJobById(parseInt(req.params.id));
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json(job);
  } catch (err) {
    console.error('Error fetching job:', err);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// Scrape job detail content (fetches from source page)
app.post('/api/jobs/:id/detail', async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    const job = await scrapeJobDetail(jobId);
    res.json(job);
  } catch (err) {
    console.error('Error scraping job detail:', err);
    res.status(500).json({ error: err.message || 'Failed to scrape job detail' });
  }
});

// Get stats
app.get('/api/stats', (req, res) => {
  try {
    const stats = getStats();
    stats.isScraping = isScraping;
    stats.lastScrapeResult = lastScrapeResult;
    res.json(stats);
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Trigger scrape
app.post('/api/scrape', async (req, res) => {
  if (isScraping) {
    return res.status(429).json({ error: 'Scraping already in progress' });
  }

  isScraping = true;
  res.json({ message: 'Scraping started', status: 'in_progress' });

  try {
    const pages = parseInt(req.body?.pages) || 2;
    lastScrapeResult = await scrapeAll(pages);
  } catch (err) {
    console.error('Scrape error:', err);
    lastScrapeResult = { error: err.message };
  } finally {
    isScraping = false;
  }
});

// Scrape single source
app.post('/api/scrape/:source', async (req, res) => {
  if (isScraping) {
    return res.status(429).json({ error: 'Scraping already in progress' });
  }

  const scrapers = {
    topcv: scrapeTopCV,
    vietnamworks: scrapeVietnamWorks,
    careerbuilder: scrapeCareerBuilder,
    timviecnhanh: scrapeTimViecNhanh,
    vieclam24h: scrapeViecLam24h,
    careerviet: scrapeCareerViet,
  };

  const scraperFn = scrapers[req.params.source?.toLowerCase()];
  if (!scraperFn) {
    return res.status(400).json({ error: 'Unknown source' });
  }

  isScraping = true;
  res.json({ message: `Scraping ${req.params.source} started` });

  try {
    await scraperFn(2);
  } catch (err) {
    console.error(`Scrape ${req.params.source} error:`, err);
  } finally {
    isScraping = false;
  }
});

// Get scraping status
app.get('/api/scrape/status', (req, res) => {
  res.json({ isScraping, lastScrapeResult });
});

// Demo page route
app.get('/demo', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'demo.html'));
});

// Detail page route
app.get('/job/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'detail.html'));
});

// SPA fallback
app.get('{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Job Aggregator running at http://localhost:${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api/jobs`);
  console.log(`\nTrigger scrape: POST http://localhost:${PORT}/api/scrape\n`);
});
