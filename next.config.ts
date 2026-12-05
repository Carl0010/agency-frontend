import type { NextConfig } from 'next';

/**
 * The browser talks to the API through this origin (`/api/v1/*` is proxied),
 * so the httpOnly refresh cookie is first-party and no CORS is involved.
 * Only the realtime socket connects to the API origin directly.
 * Rewrites are fixed at build time: set API_INTERNAL_URL (and NEXT_PUBLIC_WS_URL) when building.
 * In the Docker deployment Caddy routes /api and /ws to the API before they reach Next.js.
 */
const apiOrigin = process.env.API_INTERNAL_URL ?? 'http://127.0.0.1:4100';

const config: NextConfig = {
  reactStrictMode: true,
  // Quiet Pro ships TypeScript sources (vendor/carl0010-quiet-pro-*.tgz).
  transpilePackages: ['@carl0010/quiet-pro'],
  poweredByHeader: false,
  // A self-contained server (.next/standalone) for the Docker image; `next start` still works.
  output: 'standalone',
  async redirects() {
    return [
      // My work became My tasks (D-034): old links and bookmarks still land.
      { source: '/w/:workspaceId/my-work/:path*', destination: '/w/:workspaceId/my-tasks/:path*', permanent: true },
      // Project chat (the Shared and Team channels) is hidden for now; a Slack-style integration
      // comes later. Old channel links land on the project, which opens its board. Temporary, so
      // the channels can come back (restore the route pages and project-tabs.tsx from git history).
      { source: '/w/:workspaceId/p/:projectId/chat', destination: '/w/:workspaceId/p/:projectId', permanent: false },
      { source: '/w/:workspaceId/p/:projectId/team', destination: '/w/:workspaceId/p/:projectId', permanent: false },
      { source: '/portal/:projectId/chat', destination: '/portal/:projectId', permanent: false },
    ];
  },
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${apiOrigin}/api/v1/:path*` }];
  },
};

export default config;
