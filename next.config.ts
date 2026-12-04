import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 不在 next dev / next build 时改写仓库内的 AGENTS.md（由工作区运行时管理）。
  agentRules: false,
  // e2e 与 curl 冒烟可通过 127.0.0.1 访问本地 dev server。
  allowedDevOrigins: ["127.0.0.1"],
  // 仓库根目录存在上级目录锁文件时，显式固定 Turbopack 的工作根，避免误判 workspace。
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
