/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@soarcaster/db', '@soarcaster/engine', '@soarcaster/shared'],
};

module.exports = nextConfig;
