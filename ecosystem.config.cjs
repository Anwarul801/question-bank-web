// PM2: keeps the website running and restarts it after a crash or a server reboot.
//   pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: "abcquestion-web",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3005 -H 127.0.0.1",
      cwd: __dirname,
      instances: 1,
      autorestart: true,
      max_memory_restart: "700M",
      env: { NODE_ENV: "production" },
    },
  ],
};
