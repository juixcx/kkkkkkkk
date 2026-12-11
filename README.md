# ULTRA OBF PRO

เว็บแอปสำหรับย่อ HTML/CSS และ Obfuscate JavaScript โดยใช้ Node.js เป็น backend

## ติดตั้ง
ต้องติดตั้ง Node.js 18 หรือใหม่กว่า

```bash
npm install
npm start
```

จากนั้นเปิด `http://localhost:3000`

## โครงสร้าง
- `server.js` — API และ backend สำหรับประมวลผล
- `public/index.html` — หน้าเว็บ
- `public/style.css` — รูปแบบหน้าเว็บ
- `public/app.js` — การทำงานฝั่ง browser
- `package.json` — dependencies และคำสั่ง

## การใช้งาน
1. เลือก JavaScript หรือ HTML
2. วางโค้ดต้นฉบับ
3. เลือกระดับ Normal, Strong หรือ Maximum (มีผลกับ JavaScript)
4. กดเริ่มแปลง
5. คัดลอกหรือดาวน์โหลดผลลัพธ์

## หมายเหตุ
- HTML mode ย่อ markup และ CSS; inline JavaScript จะไม่ถูก obfuscate ในโหมดนี้
- JavaScript obfuscation ไม่ใช่ encryption และไม่สามารถป้องกันการ reverse engineer ได้ 100%
- ทดสอบ output ก่อนนำไป production เสมอ
- หากเปิดให้คนทั่วไปใช้งานบนอินเทอร์เน็ต ควรเพิ่ม authentication, HTTPS, quotas และ monitoring
- API ไม่เขียน source ลงฐานข้อมูลหรือไฟล์ แต่โค้ดจะถูกประมวลผลในหน่วยความจำของเซิร์ฟเวอร์
