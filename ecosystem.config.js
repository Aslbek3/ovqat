// PM2 konfiguratsiyasi.  Ishga tushirish:  pm2 start ecosystem.config.js
// PORT — VPS'da bo'sh port tekshirilib, shu yerga yoziladi (hozircha 3070).
module.exports = {
  apps: [
    {
      name: "ovqat-tanla",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start",
      env: {
        NODE_ENV: "production",
        PORT: 3070,
      },
      max_memory_restart: "300M",
      autorestart: true,
    },
  ],
};
