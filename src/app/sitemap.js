import {INDEX_SITE,SITE_URL,LAST_UPDATED} from './site-config';
const images=['/assets/vignesh-b-s.jpg','/assets/portrait.jpg','/assets/vignesh-b-s-hero.jpg'].map(p=>SITE_URL+p);
const pages=[['',1],['/achievements',0.8],['/resume',0.7],['/contact',0.6]];
export default function sitemap(){return INDEX_SITE?pages.map(([path,priority])=>({url:SITE_URL+path,lastModified:new Date(LAST_UPDATED),changeFrequency:'monthly',priority,...(path?{}:{images})})):[]}
