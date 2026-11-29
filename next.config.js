// Safety net: if the old .xyz ever reaches this app, send it to the .com, same path, permanently (308).
// The main redirect should also be set in Vercel's domain settings.
module.exports = {
  async redirects() {
    return ['vigneshbs.xyz', 'www.vigneshbs.xyz'].map(host => ({
      source: '/:path*',
      has: [{ type: 'host', value: host }],
      destination: 'https://www.vigneshbs.com/:path*',
      permanent: true,
    }));
  },
};
