/** @type {import('next').NextConfig} */
export default {
  async headers() {
    const keep = value => [{key: 'Cache-Control', value}];
    return [
      {source: '/fonts/:file*', headers: keep('public, max-age=31536000, immutable')},
      {source: '/assets/:file*', headers: keep('public, max-age=86400, stale-while-revalidate=604800')},
    ];
  },
};
