import { defineConfig } from 'vite';

export default defineConfig({
  // 相对路径打包，同时兼容 GitHub Pages 子路径与 Vercel 根目录部署
  base: './',
  server: {
    port: 5173,
    open: false,
  },
});
