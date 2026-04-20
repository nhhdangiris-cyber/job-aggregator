// ============================================================
// JobHub Vietnam - Frontend Application
// ============================================================

const API_BASE = '';

// State
const state = {
  currentSource: 'all',
  currentSearch: '',
  currentLocation: '',
  currentPage: 1,
  totalPages: 1,
  isScraping: false,
};

// ============================================================
// DOM Elements
// ============================================================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const els = {
  searchInput: $('#search-input'),
  searchLocation: $('#search-location'),
  searchBtn: $('#search-btn'),
  btnScrape: $('#btn-scrape'),
  btnScrapeEmpty: $('#btn-scrape-empty'),
  jobsGrid: $('#jobs-grid'),
  loadingState: $('#loading-state'),
  emptyState: $('#empty-state'),
  pagination: $('#pagination'),
  prevPage: $('#prev-page'),
  nextPage: $('#next-page'),
  pageNumbers: $('#page-numbers'),
  showingCount: $('#showing-count'),
  totalCount: $('#total-count'),
  jobsTitle: $('#jobs-title'),
  statTotal: $('#stat-total'),
  statSources: $('#stat-sources'),
  statUpdated: $('#stat-updated'),
  modalOverlay: $('#modal-overlay'),
  progressFill: $('#progress-fill'),
  progressText: $('#progress-text'),
  toastContainer: $('#toast-container'),
};

// ============================================================
// API Functions
// ============================================================
async function fetchJobs() {
  const params = new URLSearchParams({
    page: state.currentPage,
    limit: 20,
  });

  if (state.currentSource !== 'all') params.set('source', state.currentSource);
  if (state.currentSearch) params.set('search', state.currentSearch);
  if (state.currentLocation) params.set('location', state.currentLocation);

  try {
    const res = await fetch(`${API_BASE}/api/jobs?${params}`);
    if (!res.ok) throw new Error('Failed to fetch jobs');
    return await res.json();
  } catch (err) {
    console.error('Error fetching jobs:', err);
    showToast('Không thể tải dữ liệu việc làm', 'error');
    return { jobs: [], total: 0, page: 1, totalPages: 1 };
  }
}

async function fetchStats() {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    if (!res.ok) throw new Error('Failed to fetch stats');
    return await res.json();
  } catch (err) {
    console.error('Error fetching stats:', err);
    return null;
  }
}

async function triggerScrape() {
  try {
    const res = await fetch(`${API_BASE}/api/scrape`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pages: 2 }),
    });
    return await res.json();
  } catch (err) {
    console.error('Error triggering scrape:', err);
    showToast('Không thể bắt đầu thu thập dữ liệu', 'error');
    return null;
  }
}

// ============================================================
// Render Functions
// ============================================================
function renderJobs(data) {
  const { jobs, total, page, totalPages } = data;

  state.currentPage = page;
  state.totalPages = totalPages;

  // Update counts
  els.showingCount.textContent = jobs.length;
  els.totalCount.textContent = total.toLocaleString();

  // Show/hide states
  els.loadingState.style.display = 'none';

  if (jobs.length === 0) {
    els.emptyState.style.display = 'block';
    els.jobsGrid.innerHTML = '';
    els.pagination.style.display = 'none';
    return;
  }

  els.emptyState.style.display = 'none';
  els.pagination.style.display = totalPages > 1 ? 'flex' : 'none';

  // Render job cards
  els.jobsGrid.innerHTML = jobs.map((job) => {
    const logoHtml = job.logo_url
      ? `<img src="${escapeHtml(job.logo_url)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'job-logo-placeholder\\'>🏢</span>'">`
      : '<span class="job-logo-placeholder">🏢</span>';

    const salary = job.salary || 'Thỏa thuận';
    const location = job.location || '';
    const timeAgo = getTimeAgo(job.scraped_at);

    return `
      <a class="job-card" href="/job/${job.id}">
        <div class="job-logo">${logoHtml}</div>
        <div class="job-info">
          <div class="job-title">${escapeHtml(job.title)}</div>
          <div class="job-company">${escapeHtml(job.company || 'Công ty')}</div>
          <div class="job-tags">
            <span class="job-tag job-tag-salary">💰 ${escapeHtml(salary)}</span>
            ${location ? `<span class="job-tag job-tag-location">📍 ${escapeHtml(location)}</span>` : ''}
            ${job.experience ? `<span class="job-tag">👤 ${escapeHtml(job.experience)}</span>` : ''}
            ${job.deadline ? `<span class="job-tag">📅 ${escapeHtml(job.deadline)}</span>` : ''}
          </div>
        </div>
        <div class="job-right">
          <span class="job-source-badge" data-source="${escapeHtml(job.source)}">${escapeHtml(job.source)}</span>
          <span class="job-time">${timeAgo}</span>
        </div>
      </a>
    `;
  }).join('');

  // Render pagination
  renderPagination();
}

function renderPagination() {
  const { currentPage, totalPages } = state;

  els.prevPage.disabled = currentPage <= 1;
  els.nextPage.disabled = currentPage >= totalPages;

  // Generate page numbers
  const pages = [];
  const maxVisible = 5;
  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  start = Math.max(1, end - maxVisible + 1);

  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push('...');
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (end < totalPages) {
    if (end < totalPages - 1) pages.push('...');
    pages.push(totalPages);
  }

  els.pageNumbers.innerHTML = pages.map((p) => {
    if (p === '...') return '<span class="page-num" style="pointer-events: none; opacity: 0.5;">...</span>';
    return `<button class="page-num ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
  }).join('');
}

function updateStats(stats) {
  if (!stats) return;

  els.statTotal.textContent = (stats.total || 0).toLocaleString();

  const activeSources = (stats.sources || []).filter(s => s.count > 0).length;
  els.statSources.textContent = activeSources;

  if (stats.lastScrape) {
    const d = new Date(stats.lastScrape + 'Z');
    els.statUpdated.textContent = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  // Update source counts
  const countAll = document.getElementById('count-all');
  if (countAll) countAll.textContent = (stats.total || 0).toLocaleString();

  (stats.sources || []).forEach(({ source, count }) => {
    const el = document.getElementById(`count-${source}`);
    if (el) el.textContent = count.toLocaleString();
  });
}

// ============================================================
// Scraping UI
// ============================================================
function showScrapeModal() {
  els.modalOverlay.style.display = 'flex';
  els.progressFill.style.width = '0%';
  els.progressText.textContent = 'Đang kết nối tới các trang tuyển dụng...';

  // Reset all source items
  document.querySelectorAll('.scrape-source-item').forEach((el) => {
    el.classList.remove('done', 'error');
    el.querySelector('.source-status').textContent = '⏳';
  });

  // Animate progress
  let progress = 0;
  const progressInterval = setInterval(() => {
    progress += Math.random() * 8;
    if (progress > 95) progress = 95;
    els.progressFill.style.width = progress + '%';
  }, 500);

  // Poll for completion
  const pollInterval = setInterval(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/scrape/status`);
      const data = await res.json();

      if (!data.isScraping) {
        clearInterval(progressInterval);
        clearInterval(pollInterval);

        els.progressFill.style.width = '100%';
        els.progressText.textContent = 'Hoàn tất!';

        // Update source statuses
        if (Array.isArray(data.lastScrapeResult)) {
          data.lastScrapeResult.forEach((result) => {
            const item = document.querySelector(`.scrape-source-item[data-src="${result.source}"]`);
            if (item) {
              if (result.status === 'fulfilled' && result.count > 0) {
                item.classList.add('done');
                item.querySelector('.source-status').textContent = `✅ ${result.count}`;
              } else if (result.error) {
                item.classList.add('error');
                item.querySelector('.source-status').textContent = '❌';
              } else {
                item.classList.add('done');
                item.querySelector('.source-status').textContent = `⚠️ 0`;
              }
            }
          });
        }

        state.isScraping = false;
        els.btnScrape.classList.remove('scraping');

        // Wait a bit then close modal and refresh
        setTimeout(async () => {
          els.modalOverlay.style.display = 'none';
          showToast('Thu thập dữ liệu hoàn tất! 🎉', 'success');
          await loadData();
        }, 2000);
      } else {
        // Update progress text with varying messages
        const messages = [
          'Đang thu thập từ TopCV...',
          'Đang thu thập từ VietnamWorks...',
          'Đang thu thập từ CareerBuilder...',
          'Đang phân tích dữ liệu...',
          'Đang lưu vào cơ sở dữ liệu...',
        ];
        els.progressText.textContent = messages[Math.floor(Math.random() * messages.length)];
      }
    } catch (err) {
      // continue polling
    }
  }, 3000);
}

function hideScrapeModal() {
  els.modalOverlay.style.display = 'none';
}

// ============================================================
// Toast Notifications
// ============================================================
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
  els.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ============================================================
// Utilities
// ============================================================
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function getTimeAgo(dateStr) {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr + (dateStr.includes('Z') ? '' : 'Z'));
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return date.toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// ============================================================
// Data Loading
// ============================================================
async function loadData() {
  els.loadingState.style.display = 'block';
  els.emptyState.style.display = 'none';
  els.jobsGrid.innerHTML = '';

  const [jobsData, stats] = await Promise.all([fetchJobs(), fetchStats()]);

  renderJobs(jobsData);
  updateStats(stats);
}

// ============================================================
// Event Handlers
// ============================================================
function initEvents() {
  // Search
  els.searchBtn.addEventListener('click', () => {
    state.currentSearch = els.searchInput.value.trim();
    state.currentLocation = els.searchLocation.value.trim();
    state.currentPage = 1;
    loadData();
  });

  els.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      state.currentSearch = els.searchInput.value.trim();
      state.currentLocation = els.searchLocation.value.trim();
      state.currentPage = 1;
      loadData();
    }
  });

  els.searchLocation.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      state.currentSearch = els.searchInput.value.trim();
      state.currentLocation = els.searchLocation.value.trim();
      state.currentPage = 1;
      loadData();
    }
  });

  // Source filter
  document.querySelectorAll('.source-card').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.source-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.currentSource = card.dataset.source;
      state.currentPage = 1;

      // Update title
      const name = card.querySelector('.source-name').textContent;
      els.jobsTitle.textContent = state.currentSource === 'all' ? 'Việc Làm Mới Nhất' : `Việc Làm từ ${name}`;

      loadData();
    });
  });

  // Pagination
  els.prevPage.addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      loadData();
      scrollToJobs();
    }
  });

  els.nextPage.addEventListener('click', () => {
    if (state.currentPage < state.totalPages) {
      state.currentPage++;
      loadData();
      scrollToJobs();
    }
  });

  els.pageNumbers.addEventListener('click', (e) => {
    const btn = e.target.closest('.page-num');
    if (btn && btn.dataset.page) {
      state.currentPage = parseInt(btn.dataset.page);
      loadData();
      scrollToJobs();
    }
  });

  // Scrape button
  els.btnScrape.addEventListener('click', startScrape);

  if (els.btnScrapeEmpty) {
    els.btnScrapeEmpty.addEventListener('click', startScrape);
  }

  // Modal close on overlay click
  els.modalOverlay.addEventListener('click', (e) => {
    if (e.target === els.modalOverlay && !state.isScraping) {
      hideScrapeModal();
    }
  });

  // Header scroll effect
  window.addEventListener('scroll', debounce(() => {
    const header = document.getElementById('header');
    if (window.scrollY > 50) {
      header.style.boxShadow = 'var(--shadow-md)';
    } else {
      header.style.boxShadow = 'none';
    }
  }, 50));

  // Nav buttons
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (btn.dataset.section === 'jobs') {
        scrollToJobs();
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}

async function startScrape() {
  if (state.isScraping) return;

  state.isScraping = true;
  els.btnScrape.classList.add('scraping');

  const result = await triggerScrape();
  if (result) {
    showScrapeModal();
  } else {
    state.isScraping = false;
    els.btnScrape.classList.remove('scraping');
  }
}

function scrollToJobs() {
  const section = document.getElementById('jobs-section');
  if (section) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ============================================================
// Initialize
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initEvents();
  loadData();
});
