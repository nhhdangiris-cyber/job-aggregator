const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'jobs.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initTables();
  }
  return db;
}

function initTables() {
  const d = getDb();
  d.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      source_url TEXT,
      title TEXT NOT NULL,
      company TEXT,
      location TEXT,
      salary TEXT,
      deadline TEXT,
      description TEXT,
      detail_url TEXT UNIQUE,
      logo_url TEXT,
      tags TEXT,
      experience TEXT,
      job_type TEXT,
      full_content TEXT DEFAULT '',
      full_requirements TEXT DEFAULT '',
      full_benefits TEXT DEFAULT '',
      contact_info TEXT DEFAULT '',
      detail_scraped_at DATETIME,
      scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scrape_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      status TEXT NOT NULL,
      jobs_count INTEGER DEFAULT 0,
      error_message TEXT,
      scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_source ON jobs(source);
    CREATE INDEX IF NOT EXISTS idx_jobs_scraped_at ON jobs(scraped_at);
    CREATE INDEX IF NOT EXISTS idx_jobs_detail_url ON jobs(detail_url);
  `);

  // Auto-migrate: add new columns if they don't exist
  try { d.exec('ALTER TABLE jobs ADD COLUMN full_content TEXT DEFAULT ""'); } catch(e) {}
  try { d.exec('ALTER TABLE jobs ADD COLUMN full_requirements TEXT DEFAULT ""'); } catch(e) {}
  try { d.exec('ALTER TABLE jobs ADD COLUMN full_benefits TEXT DEFAULT ""'); } catch(e) {}
  try { d.exec('ALTER TABLE jobs ADD COLUMN contact_info TEXT DEFAULT ""'); } catch(e) {}
  try { d.exec('ALTER TABLE jobs ADD COLUMN detail_scraped_at DATETIME'); } catch(e) {}
}

function upsertJob(job) {
  const d = getDb();
  const stmt = d.prepare(`
    INSERT INTO jobs (source, source_url, title, company, location, salary, deadline, description, detail_url, logo_url, tags, experience, job_type)
    VALUES (@source, @source_url, @title, @company, @location, @salary, @deadline, @description, @detail_url, @logo_url, @tags, @experience, @job_type)
    ON CONFLICT(detail_url) DO UPDATE SET
      title = excluded.title,
      company = excluded.company,
      location = excluded.location,
      salary = excluded.salary,
      deadline = excluded.deadline,
      description = excluded.description,
      logo_url = excluded.logo_url,
      tags = excluded.tags,
      experience = excluded.experience,
      job_type = excluded.job_type,
      scraped_at = CURRENT_TIMESTAMP
  `);

  return stmt.run({
    source: job.source || '',
    source_url: job.source_url || '',
    title: job.title || '',
    company: job.company || '',
    location: job.location || '',
    salary: job.salary || '',
    deadline: job.deadline || '',
    description: job.description || '',
    detail_url: job.detail_url || '',
    logo_url: job.logo_url || '',
    tags: job.tags || '',
    experience: job.experience || '',
    job_type: job.job_type || '',
  });
}

function upsertJobs(jobs) {
  const d = getDb();
  const insertMany = d.transaction((jobList) => {
    for (const job of jobList) {
      upsertJob(job);
    }
  });
  insertMany(jobs);
}

function getJobById(id) {
  const d = getDb();
  return d.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
}

function updateJobDetail(id, detail) {
  const d = getDb();
  d.prepare(`
    UPDATE jobs SET
      full_content = @full_content,
      full_requirements = @full_requirements,
      full_benefits = @full_benefits,
      contact_info = @contact_info,
      detail_scraped_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `).run({
    id,
    full_content: detail.full_content || '',
    full_requirements: detail.full_requirements || '',
    full_benefits: detail.full_benefits || '',
    contact_info: detail.contact_info || '',
  });
}

function getJobs({ source, search, page = 1, limit = 20, location }) {
  const d = getDb();
  let where = [];
  let params = {};

  if (source && source !== 'all') {
    where.push('source = @source');
    params.source = source;
  }

  if (search) {
    where.push('(title LIKE @search OR company LIKE @search OR description LIKE @search)');
    params.search = `%${search}%`;
  }

  if (location) {
    where.push('location LIKE @location');
    params.location = `%${location}%`;
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const countStmt = d.prepare(`SELECT COUNT(*) as total FROM jobs ${whereClause}`);
  const total = countStmt.get(params).total;

  const jobsStmt = d.prepare(`SELECT * FROM jobs ${whereClause} ORDER BY scraped_at DESC LIMIT @limit OFFSET @offset`);
  const jobsList = jobsStmt.all({ ...params, limit, offset });

  return {
    jobs: jobsList,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  };
}

function getStats() {
  const d = getDb();
  const total = d.prepare('SELECT COUNT(*) as count FROM jobs').get().count;
  const sources = d.prepare('SELECT source, COUNT(*) as count FROM jobs GROUP BY source').all();
  const lastScrape = d.prepare('SELECT MAX(scraped_at) as last FROM scrape_log').get();
  const locations = d.prepare("SELECT location, COUNT(*) as count FROM jobs WHERE location != '' GROUP BY location ORDER BY count DESC LIMIT 10").all();

  return { total, sources, lastScrape: lastScrape?.last, topLocations: locations };
}

function logScrape(source, status, jobsCount, errorMessage) {
  const d = getDb();
  d.prepare('INSERT INTO scrape_log (source, status, jobs_count, error_message) VALUES (?, ?, ?, ?)').run(source, status, jobsCount, errorMessage || null);
}

function clearOldJobs(daysOld = 30) {
  const d = getDb();
  d.prepare(`DELETE FROM jobs WHERE scraped_at < datetime('now', '-' || ? || ' days')`).run(daysOld);
}

module.exports = { getDb, upsertJob, upsertJobs, getJobById, updateJobDetail, getJobs, getStats, logScrape, clearOldJobs, initTables };
