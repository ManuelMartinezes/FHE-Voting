/** @type {import('next').NextConfig} */
const isGitHubActions = process.env.GITHUB_ACTIONS === 'true';

function computeGhPagesBasePath() {
  if (!isGitHubActions) return '';
  const repo = (process.env.GITHUB_REPOSITORY || '').split('/')[1] || '';
  const owner = process.env.GITHUB_REPOSITORY_OWNER || '';
  const isUserSite = repo.toLowerCase() === `${owner.toLowerCase()}.github.io`;
  return isUserSite ? '' : `/${repo}`;
}

const basePath = computeGhPagesBasePath();
const assetPrefix = basePath ? `${basePath}/` : undefined;

const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true,
  basePath,
  assetPrefix,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;


