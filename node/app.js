const express = require('express');
const puppeteer = require('puppeteer');
const app = express();
const port = 3000;

// الواجهة الأمامية المدمجة
const htmlPage = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>تنزيل فيديو سينمانا المباشر</title>
    <style>
        body { background: #111; color: #fff; font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
        .card { background: #222; padding: 30px; border-radius: 12px; width: 400px; text-align: center; border: 1px solid #444; }
        input { width: 100%; padding: 12px; margin: 15px 0; border-radius: 5px; border: 1px solid #555; background: #000; color: #fff; box-sizing: border-box; }
        button { background: #e50914; color: white; border: none; padding: 12px 20px; border-radius: 5px; cursor: pointer; width: 100%; font-weight: bold; }
        button:disabled { background: #555; }
        #msg { margin-top: 15px; color: #aaa; font-size: 14px; }
    </style>
</head>
<body>
    <div class="card">
        <h2>سينمانا داونلودر</h2>
        <input type="text" id="link" placeholder="أدخل رابط صفحة الفيلم هنا...">
        <button id="btn" onclick="download()">بدء التحميل المباشر</button>
        <div id="msg"></div>
    </div>

    <script>
        async function download() {
            const url = document.getElementById('link').value;
            const msg = document.getElementById('msg');
            const btn = document.getElementById('btn');

            if(!url) return alert("يرجى وضع الرابط!");

            btn.disabled = true;
            msg.innerHTML = "جاري كشط الرابط المباشر... قد يستغرق الأمر 10 ثواني";

            try {
                // طلب الرابط من السيرفر (Back-end)
                const res = await fetch('/get-video?url=' + encodeURIComponent(url));
                const data = await res.json();

                if(data.success && data.videoUrl) {
                    msg.innerHTML = "<b style='color:green'>تم بنجاح! سيبدأ التحميل...</b>";
                    
                    // إنشاء عنصر تحميل مخفي لضمان التنزيل وليس الفتح
                    const a = document.createElement('a');
                    a.href = data.videoUrl;
                    a.setAttribute('download', 'video.mp4');
                    a.click();
                } else {
                    msg.innerHTML = "<b style='color:red'>فشل: " + data.error + "</b>";
                }
            } catch (e) {
                msg.innerHTML = "<b style='color:red'>خطأ في الاتصال بالسيرفر</b>";
            } finally {
                btn.disabled = false;
            }
        }
    </script>
</body>
</html>
`;

app.get('/', (req, res) => res.send(htmlPage));

// المحرك الذي يستخرج الرابط الحقيقي
app.get('/get-video', async (req, res) => {
    const target = req.query.url;
    let browser;
    try {
        browser = await puppeteer.launch({ headless: "new" });
        const page = await browser.newPage();
        
        // محاكاة متصفح حقيقي لكي لا يعرف الموقع أنك "بوت"
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
        
        await page.goto(target, { waitUntil: 'networkidle2', timeout: 30000 });

        // البحث عن الرابط الذي ينتهي بـ mp4 داخل أكواد الصفحة
        const videoUrl = await page.evaluate(() => {
            const video = document.querySelector('video') || document.querySelector('source');
            return video ? video.src : null;
        });

        await browser.close();

        if (videoUrl) {
            res.json({ success: true, videoUrl: videoUrl });
        } else {
            res.json({ success: false, error: "لم يتم العثور على ملف الفيديو. تأكد من أن الرابط يعمل في متصفحك العادي." });
        }
    } catch (err) {
        if (browser) await browser.close();
        res.json({ success: false, error: err.message });
    }
});

app.listen(port, () => console.log(`السيرفر يعمل: http://localhost:${port}`));
