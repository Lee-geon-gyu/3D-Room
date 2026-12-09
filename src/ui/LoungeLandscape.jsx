export const endingLandscapeAsset=`${import.meta.env.BASE_URL}assets/ending/gallery-marble-farewell.webp`;

export function LoungeLandscape(){
 return <div className="lounge-landscape"><img src={endingLandscapeAsset} alt="" decoding="async" fetchPriority="high"/></div>;
}
