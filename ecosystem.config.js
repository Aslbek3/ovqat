// PM2 konfiguratsiyasi.  Ishga tushirish:  pm2 start ecosystem.config.js
//
// VPS: Node 22 (nvm) — tizimning standart Node'iga (v12) tegmaymiz, shuning uchun interpreter to'liq yo'l bilan.
// Boshqa yo'l kerak bo'lsa:  NODE_BIN=/yo'l/node pm2 start ecosystem.config.js
// Port: VPS'da 3220 (bo'sh port tekshirilgan); faqat 127.0.0.1 da tinglaydi — tashqariga nginx chiqaradi.
const PORT = Number(process.env.PORT) || 3220;

module.exports = {
  apps: [
    {
      name: "ovqat-tanla",
      cwd: __dirname,
      interpreter: process.env.NODE_BIN || "/root/.nvm/versions/node/v22.23.1/bin/node",
      script: "node_modules/next/dist/bin/next",
      args: `start -H 127.0.0.1 -p ${PORT}`,
      env: { NODE_ENV: "production", PORT },
      max_memory_restart: "600M",
      autorestart: true,
      time: true,
    },
  ],
};