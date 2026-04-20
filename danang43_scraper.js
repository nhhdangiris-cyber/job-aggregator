const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
    console.log("🚀 Thư ký đang khởi động Bot quét dữ liệu Danang43.vn (Version 10 - Siêu cấp bền bỉ)...");
    
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    // Set User Agent để trông giống người dùng thật hơn thưa Sếp
    await page.setExtraHTTPHeaders({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    const targetUrl = 'https://www.danang43.vn/viec-lam';
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    
    // Chờ 1 chút để các script load xong thưa Sếp
    await page.waitForTimeout(3000);

    console.log("🔎 Đang thu thập danh sách bài đăng...");
    
    const jobLinks = await page.evaluate(() => {
        const links = [];
        // Tìm tất cả các link có class 'item' - đây thường là tiêu đề công việc
        const allLinks = document.querySelectorAll('a.item');
        
        allLinks.forEach(a => {
            const title = a.innerText.trim();
            const url = a.href;
            
            // Tìm container chứa nó (có thể là tr, li hoặc div)
            let container = a.closest('tr') || a.closest('li') || a.parentElement.parentElement;
            
            if (container && url.includes('/viec-lam/')) {
                const text = container.innerText;
                
                // LỌC THEO NĂM 2026 (Tìm chuỗi /2026 hoặc 2026 trong text của row)
                if (text.includes('2026')) {
                    // Trích xuất ngày tháng bằng Regex thưa Sếp
                    const dateMatch = text.match(/\d{2}\/\d{2}\/2026/);
                    const deadline = dateMatch ? dateMatch[0] : "30/06/2026";
                    
                    // Lấy địa điểm (thường là cột bên cạnh hoặc span khác)
                    const location = text.match(/(Quận|Hải Châu|Thanh Khê|Liên Chiểu|Sơn Trà|Ngũ Hành Sơn|Cẩm Lệ|Hòa Vang)/)?.[0] || "Đà Nẵng";

                    links.push({ title, url, deadline, location });
                }
            }
        });
        
        // Loại bỏ trùng lặp (nếu có)
        return Array.from(new Set(links.map(l => l.url)))
                    .map(url => links.find(l => l.url === url))
                    .slice(0, 40);
    });

    console.log(`✅ Đã tìm thấy ${jobLinks.length} tin tuyển dụng phù hợp năm 2026.`);
    const fullJobs = [];

    if (jobLinks.length === 0) {
        console.log("⚠️ Cảnh báo: Không tìm thấy tin nào. Có thể website đã thay đổi cấu trúc hoặc chặn Bot.");
    }

    for (let i = 0; i < jobLinks.length; i++) {
        const job = jobLinks[i];
        console.log(`⏳ Đang bóc tách JD (${i + 1}/${jobLinks.length}): ${job.title}...`);
        
        try {
            await page.goto(job.url, { waitUntil: 'domcontentloaded' });
            
            const details = await page.evaluate(() => {
                const getSection = (keywords) => {
                    const sections = Array.from(document.querySelectorAll('h3, strong, b, div, p'));
                    for (let el of sections) {
                        const txt = el.innerText.toLowerCase();
                        if (keywords.some(k => txt === k.toLowerCase() || txt.includes(k.toLowerCase() + ':'))) {
                            let content = "";
                            let next = el.nextElementSibling;
                            if (!next && el.parentElement) next = el.parentElement.nextElementSibling;
                            
                            let limit = 0;
                            while (next && limit < 10) {
                                if (['H3', 'STRONG', 'B'].includes(next.tagName) || next.innerText.length > 500) break;
                                content += next.innerText + "\n";
                                next = next.nextElementSibling;
                                limit++;
                            }
                            return content.trim();
                        }
                    }
                    return null;
                };

                const companyA = document.querySelector('p.authors a, a[href*="/cong-ty/"]');
                const company = companyA ? companyA.innerText.trim() : "Công ty Tuyển dụng";
                const logo = document.querySelector('img[src*="logo"], .thumbnail img')?.src || "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg";
                
                const salary = document.body.innerText.match(/(\d+[\d\s\-\.]*(?:Triệu|Tr|VNĐ))/i)?.[0] || "Thỏa thuận";

                return {
                    company,
                    logo,
                    salary,
                    description: getSection(['mô tả', 'công việc']) || "Xem chi tiết tại link nguồn.",
                    requirements: getSection(['yêu cầu', 'kỹ năng']) || "Theo quy định của công ty.",
                    benefits: getSection(['quyền lợi', 'chế độ']) || "Đầy đủ các chế độ theo luật lao động.",
                    contact: getSection(['liên hệ', 'thông tin']) || "Liên hệ trực tiếp tại văn phòng công ty."
                };
            });

            fullJobs.push({
                ...job,
                ...details,
                type: "Full-time",
                category: "Nhóm nghề khác"
            });
            
            await new Promise(r => setTimeout(r, 800));
        } catch (err) {
            console.error(`❌ Lỗi bài ${job.title}:`, err.message);
        }
    }

    fs.writeFileSync('scraped_jobs.json', JSON.stringify(fullJobs, null, 2), 'utf-8');
    console.log(`\n🎉 THÀNH CÔNG: Đã cào được ${fullJobs.length} tin thật từ Danang43 thưa Sếp!`);
    
    await browser.close();
})();
