# সার্ভারে তোলা (abcquestion_web)

Laravel API যে সার্ভারে আছে (`/var/www/abc`), ওয়েবসাইটও সেখানেই চলবে: `/var/www/abc-web`, পোর্ট 3005, সামনে Nginx।

## একবারের কাজ

**১. ডোমেইনের DNS:** ওয়েবসাইটের ডোমেইনের A রেকর্ড (আর `www`) সার্ভারের IP-তে দিন।

**২. Node.js 22 আর PM2** (Node আগে থেকে থাকলে `node -v` দেখুন, 20.9-এর কম হলে আপডেট করুন):
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm i -g pm2
pm2 startup systemd -u root --hp /root    # যে কমান্ড দেখায় সেটা চালান
```

**৩. কোড সার্ভারে আনুন** (যেকোনো একটা):
- GitHub: নতুন private repo বানিয়ে লোকাল থেকে push করুন, তারপর সার্ভারে
  `git clone https://github.com/<you>/abcquestion-web.git /var/www/abc-web`
- অথবা `node_modules`, `.next`, `_to_delete` বাদে পুরো ফোল্ডার SFTP দিয়ে `/var/www/abc-web`-এ আপলোড।

**৪. এনভায়রনমেন্ট:**
```bash
cd /var/www/abc-web
cp deploy/env.production.example .env.production.local
nano .env.production.local     # ডোমেইন, APP_SIGN_KEY (Laravel .env-এর সমান), লিংকগুলো
```

**৫. বিল্ড আর চালু:**
```bash
bash deploy/deploy.sh
curl -I http://127.0.0.1:3005   # 200 আসা উচিত
```

**৬. Nginx আর SSL:**
```bash
cp deploy/nginx-abcquestion-web.conf /etc/nginx/sites-available/abcquestion-web
nano /etc/nginx/sites-available/abcquestion-web     # YOUR-DOMAIN বদলান
ln -s /etc/nginx/sites-available/abcquestion-web /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d YOUR-DOMAIN -d www.YOUR-DOMAIN
```

**৭. Laravel-এ (`/var/www/abc/.env`):**
```
TRUSTED_PROXIES=<এই সার্ভারের public IP>
WEBSITE_KEY=<openssl rand -hex 32 দিয়ে বানানো key>
```
`WEBSITE_KEY`-এর একই মান ওয়েবসাইটের `.env.production.local`-এও দিন। এটা না মিললে ওয়েবসাইটের সব ভিজিটর মিলে একজনের সীমায় আটকে যাবে।

তারপর `php artisan config:cache`। এটা না দিলে ওয়েবসাইটের সব ভিজিটর একটাই IP হিসেবে গণ্য হবে, ফলে লগইনের সীমা (মিনিটে ১০) সবার মধ্যে ভাগ হয়ে যাবে।

**৮. অন্য জায়গায় লিংক বসান:**
- Play Console › Data safety › অ্যাকাউন্ট ডিলিটের লিংক: `https://YOUR-DOMAIN/delete-account`
- অ্যাডমিনে Pages-এ `about`, `privacy-policy`, `terms`, `contact` স্লাগের পেজ থাকলে ফুটারের লিংক কাজ করবে।
- Google Search Console-এ `https://YOUR-DOMAIN/sitemap.xml` জমা দিন।

## পরে আপডেট দিতে

লোকালে পরিবর্তন করে push (বা আপলোড), তারপর সার্ভারে:
```bash
cd /var/www/abc-web && bash deploy/deploy.sh
```

## সমস্যা হলে

- `pm2 logs abcquestion-web` — ওয়েবসাইটের লগ
- `pm2 restart abcquestion-web`
- প্রশ্ন না এলে: `.env.production.local`-এর `APP_SIGN_KEY` আর Laravel-এর `APP_SIGN_KEY` মিলছে কিনা দেখুন, তারপর আবার `deploy.sh`।
