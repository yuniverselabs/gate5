export const monetizationConfig: { adsEnabled: boolean; provider: "adsense"; publisherId: string | null } = {
  adsEnabled: false,
  provider: "adsense",
  publisherId: null,
};

export function adPlacementReady(placementId: string | undefined, consentGranted: boolean) {
  return monetizationConfig.adsEnabled && consentGranted && !!placementId && /^\d{5,20}$/.test(placementId) && !!monetizationConfig.publisherId && /^ca-pub-\d{16}$/.test(monetizationConfig.publisherId);
}
