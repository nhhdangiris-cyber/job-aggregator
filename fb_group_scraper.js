const { chromium } = require('playwright');
const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

(async () => {
    console.log("🚀 Bắt đầu chạy Script thu thập Group Facebook Đà Nẵng (bằng Playwright)...");
    
    const browser = await chromium.launch({ 
        headless: false, 
        args: ['--start-maximized']
    });
    
    const context = await browser.newContext({ viewport: null });
    const page = await context.newPage();
    
    await page.goto('https://www.facebook.com/login', { waitUntil: 'networkidle' });
    
    console.log("\n=======================================================");
    console.log("⚠️ YÊU CẦU: Sếp Đăng hãy đăng nhập Facebook trên cửa sổ duyệt web vừa mở.");
    console.log("-> Sau khi quá trình đăng nhập hoàn tất và trang chủ Facebook tải xong,");
    console.log("-> Hãy quay lại cửa sổ Terminal này và NHẤN ENTER để tool bắt đầu cào data...");
    console.log("=======================================================\n");
    
    await new Promise(resolve => rl.question('', resolve));
    rl.close();

    console.log("⏳ Bắt đầu quá trình tìm kiếm tự động...");

    // Có thể thêm bớt từ khóa tùy ý
    const keywords = [
        "Việc làm Đà Nẵng",
        "Tuyển dụng Đà Nẵng",
        "Việc làm sinh viên Đà Nẵng"
    ];

    let allGroupsMap = new Map(); 
    
    for (const keyword of keywords) {
        console.log(`\n🔎 Đang tìm kiếm từ khóa: "${keyword}"...`);
        const searchUrl = `https://www.facebook.com/search/groups/?q=${encodeURIComponent(keyword)}`;
        await page.goto(searchUrl, { waitUntil: 'load' });
        
        console.log("⏳ Đang cuộn trang xuống để load thêm dữ liệu Group (Scroll down)...");
        // Scroll 12 lần để đảm bảo lấy nhiều
        for (let i = 0; i < 12; i++) {
            await page.evaluate(() => window.scrollBy(0, document.body.scrollHeight));
            await page.waitForTimeout(2500); 
        }

        console.log("🧠 Đang bóc tách dữ liệu và tìm Member...");
        const groups = await page.evaluate(() => {
            let results = [];
            
            const links = Array.from(document.querySelectorAll('a[href*="/groups/"]'));
            
            links.forEach(link => {
                let href = link.href;
                
                const match = href.match(/\/groups\/([A-Za-z0-9_.]+)/);
                if (match && match[1]) {
                    const groupId = match[1];
                    let text = link.innerText.trim();
                    
                    // Lấy tên thật sự của group
                    if (text.length > 5 && text.indexOf('\n') === -1) {
                        
                        // Lùi về tag cha (bao quát cả ô bài post) để tìm số lượng thành viên
                        let parent = link;
                        let members = "Đang ẩn / Không rõ";
                        
                        // Lùi vài cấp lên trên để lấy toàn bộ cụm thẻ Div bao phủ group này
                        for(let i=0; i < 6; i++) {
                            if (parent.parentElement) parent = parent.parentElement;
                        }
                        
                        let parentText = parent.innerText || "";
                        // Dùng Regex lấy số lượng (ví dụ: 10K members, 1,2 Tr thành viên, 10 K thành viên...)
                        let matchMember = parentText.match(/([\d\.,]+\s*[KkMmTr]*\s*(?:thành viên|members))/i);
                        
                        if(matchMember && matchMember[1]) {
                            members = matchMember[1];
                        }

                         results.push({
                            id: groupId,
                            name: text,
                            members: members,
                            url: `https://www.facebook.com/groups/${groupId}/`
                        });
                    }
                }
            });
            return results;
        });

        groups.forEach(g => {
            if (!allGroupsMap.has(g.id)) {
                allGroupsMap.set(g.id, g);
            }
        });
        
        console.log(`✅ Đã thu thập được ${groups.length} nhóm từ từ khóa "${keyword}".`);
    }

    const finalGroups = Array.from(allGroupsMap.values());
    console.log(`\n🎉 TỔNG KẾT: Đã gom được ${finalGroups.length} Group duy nhất!`);

    // Dùng \uFEFF ở ngay kí tự đầu tiên để khai báo chuẩn UTF-8 (BOM) => Mở Excel hết bị lỗi Font chữ
    let csvContent = "\uFEFFSTT,ID Group,Tên Group,Số Lượng Thành Viên,URL\n";
    finalGroups.forEach((g, index) => {
        csvContent += `${index + 1},${g.id},"${g.name}","${g.members}",${g.url}\n`;
    });

    fs.writeFileSync('DanhSach_Group_Facebook_DaNang.csv', csvContent, 'utf-8');
    console.log('💾 Đã lưu thành công dữ liệu vào file: DanhSach_Group_Facebook_DaNang.csv');

    console.log("Đóng trình duyệt sau 3 giây...");
    setTimeout(async () => {
        await browser.close();
    }, 3000);

})();
