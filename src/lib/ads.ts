const env=import.meta.env;
const publisher=env.PUBLIC_ADSENSE_PUBLISHER ?? '';
export const ads = {
  publisher,
  publisherValid: /^ca-pub-\d{16}$/.test(publisher),
  enabled: env.PUBLIC_ADS_ENABLED==='true' && env.PUBLIC_SWISSKIT_PRO!=='true',
  slot: env.PUBLIC_ADSENSE_SLOT ?? '',
};
