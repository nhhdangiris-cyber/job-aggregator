const categoriesData = [
    { title: "Kinh doanh/Bán hàng", icon: "fa-shopping-cart" },
    { title: "Marketing/PR/Quảng cáo", icon: "fa-ad" },
    { title: "Chăm sóc khách hàng", icon: "fa-headset" },
    { title: "Công nghệ Thông tin", icon: "fa-laptop-code" },
    { title: "Tài chính/Ngân hàng", icon: "fa-landmark" },
    { title: "Xây dựng", icon: "fa-hard-hat" },
    { title: "Tài xế", icon: "fa-truck", hasSub: true, subs: [
        { group: "Vận tải", items: ["Giám sát vận tải", "Điều phối vận tải", "Phân loại hàng hoá", "Công nhân bốc xếp", "Tài xế lái xe nâng", "Tài xế xe tải", "Tài xế container", "Xe chuyên dụng", "Tài xế xe khách", "Phụ xe"] },
        { group: "Đưa đón", items: ["Tài xế công nghệ", "Tài xế taxi", "Lái xe thuê", "Lái xe văn phòng", "Tài xế B2", "Lái xe cho sếp", "Tài xế xe khách"] }
    ]},
    { title: "Nhân sự/Hành chính", icon: "fa-users-cog" },
    { title: "Lao động phổ thông", icon: "fa-user-tie" },
    { title: "Bất động sản", icon: "fa-building" },
    { title: "Kế toán/Kiểm toán", icon: "fa-file-invoice-dollar" },
    { title: "Sản xuất", icon: "fa-industry" },
    { title: "Giáo dục/Đào tạo", icon: "fa-graduation-cap" },
    { title: "Bán lẻ/Dịch vụ", icon: "fa-store" },
    { title: "Logistics/Vận tải", icon: "fa-dolly" },
    { title: "Y tế/Dược", icon: "fa-pills" },
    { title: "Thiết kế", icon: "fa-palette" },
    { title: "Du lịch/Nhà hàng", icon: "fa-umbrella-beach" },
    { title: "Biên phiên dịch", icon: "fa-language" },
    { title: "Luật", icon: "fa-gavel" },
    { title: "Cơ khí/Điện", icon: "fa-bolt" },
    { title: "Nông nghiệp", icon: "fa-leaf" }
];

const jobsData = [
    { title: "Frontend Developer (ReactJS)", company: "FPT Software", location: "Quận Hải Châu", salary: "25 - 40 Triệu", type: "Full-time", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png", category: "Công nghệ Thông tin" },
    { title: "Tài xế lái xe tải B2", company: "Giao Hàng Nhanh", location: "Quận Thanh Khê", salary: "10 - 15 Triệu", type: "Full-time", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg", category: "Tài xế" },
    { title: "Nhân viên Bán hàng", company: "WinMart Đà Nẵng", location: "Quận Liên Chiểu", salary: "7 - 10 Triệu", type: "Part-time", logo: "https://brasol.vn/wp-content/uploads/2022/09/logo-the-coffee-house.png", category: "Kinh doanh/Bán hàng" },
    { title: "Kế toán Tổng hợp", company: "Sun Group", location: "Quận Hải Châu", salary: "15 - 20 Triệu", type: "Full-time", logo: "https://sungroup.com.vn/images/logo_sun.png", category: "Kế toán/Kiểm toán" },
    { title: "Tài xế Công nghệ (GrabCar)", company: "Grab Việt Nam", location: "Quận Sơn Trà", salary: "15 - 25 Triệu", type: "Freelance", logo: "https://logos-world.net/wp-content/uploads/2021/08/InterContinental-Symbol.png", category: "Tài xế" },
    { title: "Nhân viên Lễ tân", company: "Novotel Han River", location: "Quận Hải Châu", salary: "10 - 12 Triệu", type: "Full-time", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg", category: "Du lịch/Nhà hàng" },
    { title: "Marketing Executive", company: "VNG Corporation", location: "Quận Liên Chiểu", salary: "18 - 25 Triệu", type: "Full-time", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png", category: "Marketing/PR/Quảng cáo" },
    { title: "Kỹ sư Giám sát CT", company: "Đất Xanh Miền Trung", location: "Quận Ngũ Hành Sơn", salary: "14 - 18 Triệu", type: "Full-time", logo: "https://sungroup.com.vn/images/logo_sun.png", category: "Xây dựng" },
    { title: "Tài xế Taxi", company: "Mai Linh Đà Nẵng", location: "Quận Cẩm Lệ", salary: "12 - 18 Triệu", type: "Full-time", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg", category: "Tài xế" },
    { title: "Chăm sóc khách hàng", company: "Agribank Đà Nẵng", location: "Quận Hải Châu", salary: "9 - 13 Triệu", type: "Full-time", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg", category: "Chăm sóc khách hàng" },
    { title: "Tài xế lái xe Sếp", company: "Tập đoàn SunGroup", location: "Quận Hải Châu", salary: "15 - 18 Triệu", type: "Full-time", logo: "https://sungroup.com.vn/images/logo_sun.png", category: "Tài xế" },
    { title: "Lập trình viên Java", company: "Enclave", location: "Quận Sơn Trà", salary: "30 - 50 Triệu", type: "Full-time", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png", category: "Công nghệ Thông tin" }
];

function renderHorizontalCategories() {
    const container = document.getElementById('horizontal-categories');
    if (!container) return;
    container.innerHTML = categoriesData.map(cat => `
        <div class="category-item" onclick="filterByCategory('${cat.title}')">
            <i class="fas ${cat.icon}"></i>
            <span>${cat.title}</span>
            ${cat.hasSub ? `
                <div class="mega-menu">
                    ${cat.subs.map(sub => `
                        <div class="menu-column">
                            <h4>${sub.group}</h4>
                            <ul>
                                ${sub.items.map(item => `<li><a href="#" onclick="filterBySubCategory('${item}', event)">${item}</a></li>`).join('')}
                            </ul>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `).join('');
}

function filterByCategory(catName) {
    document.getElementById('keyword-search').value = catName;
    handleFilter();
    document.querySelectorAll('.category-item').forEach(el => {
        el.classList.remove('active');
        if (el.innerText.includes(catName)) el.classList.add('active');
    });
}

function filterBySubCategory(subCat, e) {
    e.stopPropagation();
    document.getElementById('keyword-search').value = subCat;
    handleFilter();
    const mega = e.target.closest('.mega-menu');
    if (mega) {
        mega.style.display = 'none';
        setTimeout(() => mega.style.display = '', 500);
    }
}

const urgentJobsData = [
    { title: "Trưởng phòng Kinh doanh", company: "Sun Group", location: "Quận Hải Châu", salary: "35 - 50 Triệu", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png" },
    { title: "Senior Java Developer", company: "FPT Software", location: "Quận Sơn Trà", salary: "40 - 60 Triệu", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png" },
    { title: "Giám đốc Marketing", company: "VNG Corp", location: "Quận Liên Chiểu", salary: "45 - 70 Triệu", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png" },
    { title: "Kế toán trưởng", company: "VinFast Đà Nẵng", location: "Quận Hải Châu", salary: "30 - 45 Triệu", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg" },
    { title: "Tài xế Container Việt - Lào", company: "Logistics HP", location: "Quận Liên Chiểu", salary: "25 - 35 Triệu", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg" },
    { title: "Quản lý Nhà hàng 5*", company: "InterContinental", location: "Quận Sơn Trà", salary: "25 - 30 Triệu", logo: "https://logos-world.net/wp-content/uploads/2021/08/InterContinental-Symbol.png" },
    { title: "Kỹ sư Cầu đường", company: "Deo Ca Group", location: "Quận Liên Chiểu", salary: "20 - 30 Triệu", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg" },
    { title: "Bác sĩ Chuyên khoa II", company: "Vinmec Đà Nẵng", location: "Quận Hải Châu", salary: "50 - 80 Triệu", logo: "https://vnn-imgs-f.vgcloud.vn/2020/07/21/11/logo-vnpt.jpg" },
    { title: "Project Manager IT", company: "Enclave", location: "Quận Sơn Trà", salary: "40 - 55 Triệu", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/FPT_logo.svg/1200px-FPT_logo.svg.png" }
];

let currentUrgentPage = 0;
function renderUrgentJobs() {
    const container = document.getElementById('urgent-jobs-container');
    if (!container) return;
    container.innerHTML = urgentJobsData.map((job, idx) => `
        <div class="urgent-card">
            <div class="urgent-badge">Tuyển Gấp</div>
            <div style="text-align: center; margin-bottom: 15px;">
                <img src="${job.logo}" style="height: 60px; object-fit: contain; background: white; border-radius: 12px; padding: 5px;">
            </div>
            <h3 style="font-size: 0.9rem; font-weight: 800; text-transform: uppercase; margin-bottom: 10px; height: 40px; overflow: hidden;">${job.title}</h3>
            <p style="color: var(--primary); font-size: 0.8rem; font-weight: 600; margin-bottom: 5px;">${job.company}</p>
            <div style="font-size: 0.75rem; color: var(--text-muted); display: flex; justify-content: space-between;">
                <span><i class="fa fa-map-marker-alt"></i> ${job.location}</span>
                <span style="color: #EF4444; font-weight: 700;">${job.salary}</span>
            </div>
            <button class="btn-primary" style="width: 100%; margin-top: 15px; padding: 8px; font-size: 0.75rem;" onclick="showJobDetail(${idx}, true)">Xem ngay</button>
        </div>
    `).join('');
}

function initUrgentSlider() {
    const track = document.getElementById('urgent-jobs-container');
    const nextBtn = document.getElementById('next-urgent');
    const prevBtn = document.getElementById('prev-urgent');
    if (!track || !nextBtn || !prevBtn) return;
    nextBtn.onclick = () => {
        currentUrgentPage = (currentUrgentPage < 2) ? currentUrgentPage + 1 : 0;
        track.style.transform = `translateX(-${currentUrgentPage * 100}%)`;
    };
    prevBtn.onclick = () => {
        currentUrgentPage = (currentUrgentPage > 0) ? currentUrgentPage - 1 : 2;
        track.style.transform = `translateX(-${currentUrgentPage * 100}%)`;
    };
}

let isHighSalaryFilterActive = false;
function toggleHighSalary() {
    isHighSalaryFilterActive = !isHighSalaryFilterActive;
    const btn = document.getElementById('high-salary-toggle');
    if (btn) {
        if (isHighSalaryFilterActive) {
            btn.classList.add('active');
            btn.innerHTML = `<i class="fa fa-check"></i> Đang lọc Lương > 20tr`;
        } else {
            btn.classList.remove('active');
            btn.innerHTML = `<i class="fa fa-dollar-sign"></i> Lương trên 20 Triệu`;
        }
        handleFilter();
    }
}

function handleFilter() {
    const keyword = document.getElementById('keyword-search').value.toLowerCase();
    const district = document.getElementById('district-filter').value;
    let filtered = jobsData.filter(job => 
        (job.title.toLowerCase().includes(keyword) || job.category.toLowerCase().includes(keyword)) && 
        (district === "" || job.location === district)
    );
    if (isHighSalaryFilterActive) {
        filtered = filtered.filter(job => {
            const salaryNumbers = job.salary.match(/\d+/g);
            return salaryNumbers && parseInt(salaryNumbers[0]) >= 20;
        });
    }
    renderJobs(filtered);
}

function renderJobs(filteredJobs = jobsData) {
    const container = document.getElementById('jobs-container');
    if (!container) return;
    if (filteredJobs.length === 0) {
        container.innerHTML = `<div style="text-align: center; padding: 60px; background: white; border-radius: 20px; width: 100%; grid-column: span 3;">
            <p style="color: var(--text-muted);"><i class="fa fa-frown"></i> Sếp ơi, Thư ký chưa thấy việc nào khớp.</p>
        </div>`;
        return;
    }
    container.innerHTML = filteredJobs.map((job, idx) => `
        <div class="job-card">
            <div class="job-info">
                <div style="width: 70px; height: 70px; background: #F1F5F9; border-radius: 12px; display: flex; align-items: center; justify-content: center; overflow: hidden; margin: 0 auto;">
                    <img src="${job.logo}" style="max-width: 70%;">
                </div>
                <h3>${job.title}</h3>
                <p style="color: var(--primary); font-weight: 600; font-size: 0.9rem; margin-bottom: 15px;">${job.company}</p>
                <div style="color: var(--text-muted); font-size: 0.85rem; display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px;">
                    <span><i class="fa fa-map-marker-alt"></i> ${job.location}</span>
                    <span style="color: #10B981; font-weight: 700;"><i class="fa fa-money-bill-wave"></i> ${job.salary}</span>
                </div>
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border-light); padding-top: 15px;">
                <span class="badge" style="background: #E0F2FE; color: #0284C7; padding: 5px 12px; border-radius: 8px; font-size: 0.7rem; display: inline-block; margin-bottom: 10px;">${job.type}</span>
                <button class="btn-primary" style="width: 100%; padding: 10px; font-size: 0.85rem;" onclick="showJobDetail(${idx})">Xem ngay</button>
            </div>
        </div>
    `).join('');
}

function showJobDetail(idx, isUrgent = false) {
    const job = isUrgent ? urgentJobsData[idx] : jobsData[idx];
    const modal = document.getElementById('job-detail-modal');
    const jdMock = {
        desc: `Tuyển dụng vị trí ${job.title} làm việc tại Đà Nẵng. Tham gia vào các dự án lớn, phối hợp cùng đội ngũ chuyên nghiệp để đạt mục tiêu kinh doanh và phát triển hệ thống.`,
        req: ["Có kinh nghiệm ở vị trí tương đương tối thiểu 1 năm.", "Chịu khó, năng động, có tinh thần trách nhiệm cao.", "Ưu tiên ứng viên có hộ khẩu tại Đà Nẵng."],
        benefits: [`Lương thưởng hấp dẫn, cạnh tranh (Lên tới ${job.salary}).`, `Đóng BHXH theo quy định.`, `Môi trường năng động, cơ hội thăng tiến.`],
        contact: { name: "Mr. Đăng - Phòng Nhân sự", phone: "0905.XXX.XXX", email: "ceo@jobconnect.vn", address: `${job.location}, Đà Nẵng` }
    };
    document.getElementById('modal-content-body').innerHTML = `
        <div style="display: flex; gap: 20px; align-items: start; margin-bottom: 30px;">
            <img src="${job.logo}" style="width: 100px; height: 100px; object-fit: contain; padding: 10px; background: white; border-radius: 20px; box-shadow: 0 5px 15px rgba(0,0,0,0.05);">
            <div style="flex: 1;">
                <h2 style="font-size: 1.8rem; color: #0F172A; text-transform: uppercase; font-weight: 800; line-height: 1.2;">${job.title}</h2>
                <p style="color: var(--primary); font-size: 1.2rem; font-weight: 700; margin-top: 5px;">${job.company}</p>
                <div style="display: flex; gap: 15px; margin-top: 10px;">
                    <span style="background: #F1F5F9; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; color: #475569;"><i class="fa fa-map-marker-alt"></i> ${job.location}</span>
                    <span style="background: #ECFDF5; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; color: #10B981; font-weight: 600;"><i class="fa fa-money-bill-wave"></i> ${job.salary}</span>
                </div>
            </div>
        </div>
        <div style="display: grid; grid-template-columns: 1.8fr 1fr; gap: 30px;">
            <div>
                <section style="margin-bottom: 25px;">
                    <h3 style="border-left: 4px solid var(--primary); padding-left: 10px; margin-bottom: 15px; font-size: 1.1rem;">MÔ TẢ CÔNG VIỆC</h3>
                    <p style="color: #475569; line-height: 1.7;">${jdMock.desc}</p>
                </section>
                <section style="margin-bottom: 25px;">
                    <h3 style="border-left: 4px solid var(--primary); padding-left: 10px; margin-bottom: 15px; font-size: 1.1rem;">YÊU CẦU</h3>
                    <ul style="color: #475569; padding-left: 20px;">${jdMock.req.map(r => `<li>${r}</li>`).join('')}</ul>
                </section>
                <section>
                    <h3 style="border-left: 4px solid var(--primary); padding-left: 10px; margin-bottom: 15px; font-size: 1.1rem;">QUYỀN LỢI</h3>
                    <ul style="color: #475569; padding-left: 20px;">${jdMock.benefits.map(b => `<li>${b}</li>`).join('')}</ul>
                </section>
            </div>
            <div style="background: #F8FAFC; border: 1px solid var(--border-light); padding: 25px; border-radius: 24px;">
                <h4 style="margin-bottom: 20px; font-size: 1rem;"><i class="fa fa-address-card"></i> LIÊN HỆ</h4>
                <div style="font-size: 0.9rem; color: #475569;">
                    <p><strong>Người liên hệ:</strong><br>${jdMock.contact.name}</p>
                    <p><strong>Số điện thoại:</strong><br><span style="color: var(--primary); font-weight: 700;">${jdMock.contact.phone}</span></p>
                    <p><strong>Email:</strong><br>${jdMock.contact.email}</p>
                    <p><strong>Địa chỉ:</strong><br>${jdMock.contact.address}</p>
                </div>
                <button class="btn-primary" style="width: 100%; margin-top: 20px;" onclick="alert('Đã gửi hồ sơ thưa Sếp!')">NỘP HỒ SƠ NGAY</button>
            </div>
        </div>`;
    modal.style.display = 'flex';
}

function closeModalLogic() {
    const modal = document.getElementById('job-detail-modal');
    if (!modal) return;
    const closeBtn = document.querySelector('.close-modal');
    if (closeBtn) closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (e) => { if (e.target == modal) modal.style.display = 'none'; };
}

document.addEventListener('DOMContentLoaded', () => {
    renderHorizontalCategories();
    renderUrgentJobs();
    initUrgentSlider();
    renderJobs();
    closeModalLogic();
    const sBtn = document.getElementById('search-btn');
    if(sBtn) sBtn.onclick = handleFilter;
    const dFilter = document.getElementById('district-filter');
    if(dFilter) dFilter.onchange = handleFilter;
    const hToggle = document.getElementById('high-salary-toggle');
    if(hToggle) hToggle.onclick = toggleHighSalary;
});
