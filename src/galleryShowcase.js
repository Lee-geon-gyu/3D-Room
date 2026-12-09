const directory='assets/gallery/showcase';
export const showcaseStone=`${directory}/obsidian.webp`;

// Art direction and assets from the portfolio remake's project screens.
const works={
 'project-01':{asset:'sweatie',category:'BRANDING',tagline:'Beyond the run, Grow with joy.',focus:[.75,.30],period:'2025. 06 – 2025. 09'},
 'project-02':{asset:'dive',category:'VIBE CODING',tagline:'Journey to Inspiration.',focus:[.75,.82],period:'2026. 06 – 2026. 08'},
 'project-03':{asset:'eatgo',category:'BRANDING',tagline:'Craft Your Healthy Diet.',focus:[.86,1],period:'2025. 09 – 2025. 11'},
 'project-04':{asset:'jw',category:'REDESIGN',tagline:'Innovation for Better Tomorrow.',focus:[.62,.60],period:'2026. 08 – 2026. 10'},
 'project-05':{asset:'oliveyoung',category:'REDESIGN',tagline:'Today’s Beauty, Everyday Radiance.',focus:[.66,.80],period:'2025. 11 – 2026. 01'},
 'project-06':{asset:'orange-card',category:'CLONE CODING',tagline:'Recreating the Original.',focus:[.84,1],period:'2025. 05 – 2025. 06',wallMarkColor:0x000000},
};

export function galleryShowcase(project){
 const artwork=works[project.id];
 if(!artwork)return {photo:project.representativeImage,mark:project.logo,category:project.category,tagline:project.tagline,focus:[.5,.5]};
 return {...artwork,photo:`${directory}/${artwork.asset}.webp`,mark:`${directory}/${artwork.asset}-mark.png`};
}
