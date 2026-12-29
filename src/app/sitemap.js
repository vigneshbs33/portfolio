import {INDEX_SITE,SITE_URL,LAST_UPDATED} from './site-config';
const abs=list=>list.map(p=>SITE_URL+p);
const A='/assets/achievements/';
// Photos that sit on each page, so Google Images can find them. Official event artwork from other
// organisations is left out on purpose; only your own photos, certificates and project screenshots are listed.
const imagesFor={
 '':abs(['/assets/vignesh-b-s.jpg','/assets/portrait.jpg','/assets/vignesh-b-s-hero.jpg','/assets/outsurance-live.png','/assets/garuda-live.png',
  A+'fidelity-cheque.webp',A+'collage1.jpg',A+'collage6.jpg',A+'moment2.jpg',A+'moment3.jpg',A+'moment5.jpg',A+'moment7.jpg',A+'moment9.jpg',A+'moment10.jpg',A+'moment12.jpg',A+'moment14.jpg',A+'moment18.jpg',A+'award0.jpeg',A+'award3.jpeg',A+'tech4bharat-gavs-cheque.jpg',A+'tech4bharat-palace-night.jpg',A+'tech4bharat-gavs-trophy.jpg']),
 '/achievements':abs([A+'fidelity-cheque.webp',A+'collage1.jpg',A+'collage6.jpg',A+'award0.jpeg',A+'award3.jpeg',
  A+'learn0preview.jpg',A+'learn1.jpeg',A+'learn2.jpg',A+'learn3.jpeg',A+'learn4.png',A+'learn5.jpeg',A+'learn6preview.jpg',A+'learn7preview.jpg',A+'learn8preview.jpg',A+'tech4bharat-gavs-cheque.jpg',A+'tech4bharat-palace-night.jpg',A+'tech4bharat-gavs-trophy.jpg']),
};
const pages=[['',1],['/achievements',0.8],['/resume',0.7],['/contact',0.6]];
export default function sitemap(){return INDEX_SITE?pages.map(([path,priority])=>({url:SITE_URL+path,lastModified:new Date(LAST_UPDATED),changeFrequency:'monthly',priority,...(imagesFor[path]?{images:imagesFor[path]}:{})})):[]}
