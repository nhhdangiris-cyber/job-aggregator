const fs = require('fs');

let raw = fs.readFileSync('DanhSach_Group_Facebook_DaNang.csv', 'utf-8');
if (raw.charCodeAt(0) === 0xFEFF) {
  raw = raw.slice(1);
}

const lines = raw.split('\n').filter(l => l.trim() !== '');
const header = lines[0];

let data = [];
for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(/^(\d+),([^,]+),"([^"]+)","([^"]+)",(https?:\/\/[^\s]+)/);
    if (match) {
        let membersString = match[4];
        let num = 0;
        let p = membersString.toLowerCase();
        
        // Bóc tách con số
        let valMatch = p.match(/([\d\.,]+)/);
        if(valMatch) {
            // Chuyển dấu phẩy thành dấu chấm để ParseFloat (ví dụ 1,2 Tr -> 1.2)
            let rawStr = valMatch[1].replace(',', '.');
            let val = parseFloat(rawStr);
            
            if (p.includes('tr')) {
                num = val * 1000000;
            } else if (p.includes('k')) {
                num = val * 1000;
            } else {
                // Nếu là số thuần túy (ví dụ 4500) và bị dính dấu chấm phẩy do Regex
                num = parseInt(valMatch[1].replace(/\.|,/g, ''), 10);
            }
        }
        
        data.push({
            id: match[2],
            name: match[3],
            membersString: membersString,
            url: match[5],
            num: num
        });
    }
}

// Sắp xếp Giảm dần (Từ lớn đến nhỏ)
data.sort((a, b) => b.num - a.num);

// Ghi lại vào CSV với số Thứ tự (STT) đếm lại từ đầu
let newCsv = "\uFEFF" + header + "\n";
data.forEach((item, idx) => {
    newCsv += `${idx + 1},${item.id},"${item.name}","${item.membersString}",${item.url}\n`;
});

fs.writeFileSync('DanhSach_Group_Facebook_DaNang.csv', newCsv, 'utf-8');
console.log("Đã sắp xếp Thành Viên từ lớn đến nhỏ thành công!");
