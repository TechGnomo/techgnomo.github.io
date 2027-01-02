export type Locale='en'|'it';
export const LOCALES=['en','it'] as const;
export const OPTIONS={tech:['project','experiment','development-note'],hospitality:['guide-chapter','hospitality-article'],enologia:['tasting']} as const;
export type Section=keyof typeof OPTIONS;
export const categories=[
['art-of-hospitality','The Art of Hospitality','L’arte dell’ospitalità'],
['restaurant-operations','Restaurant Operations','Operazioni di ristorazione'],
['roles-responsibilities','Roles & Responsibilities','Ruoli e responsabilità'],
['food-beverage','Food & Beverage Knowledge','Conoscenza di cibo e bevande'],
['leadership','Leadership & Team Management','Leadership e gestione del team'],
['guest-experience','Guest Experience','Esperienza dell’ospite'],
['training','Training & Development','Formazione e sviluppo'],
['practical-guides','Practical Service Guides','Guide pratiche di servizio']
] as const;
export type Copy={title:string;summary:string;body:string};
export type TranslationState='missing'|'needs-review'|'outdated'|'approved';
export type Wine={producer:string;name:string;vintage:string;country:string;region:string;appellation:string;grapes:string;style:string;alcohol:string;production:string};
export type Notes={appearance:string;nose:string;palate:string;finish:string;overall:string;maturity:string;pairing:string;review:string;score:string;date:string};
export type Content={id:string;section:Section;type:string;slug:string;category:string;tags:string;sourceLocale:Locale;copies:Record<Locale,Copy>;translationState:Record<Locale,TranslationState>;imageId:string;alt:string;status:'draft'|'published'|'archived';updatedAt:number;createdAt:number;publishedAt?:number;projectStatus:string;technologies:string;externalUrl:string;wine:Wine;notes:Notes;notesByLocale?:Partial<Record<Locale,Notes>>;privateNotes:string;inventoryId:string;illustrative:boolean};
export type PublicContent=Pick<Content,'id'|'section'|'type'|'slug'|'category'|'tags'|'imageId'|'alt'|'projectStatus'|'technologies'|'externalUrl'|'wine'|'notes'|'notesByLocale'|'publishedAt'|'illustrative'> & {copies:Partial<Record<Locale,Copy>>};
export type Inventory={id:string;wine:Wine;quantity:number;location:string;acquired:string;privateNotes:string;status:'in cellar'|'opened'|'consumed'|'archived';imageId:string;createdAt:number;updatedAt:number};
export type History={id:string;itemId:string;action:string;delta:number;quantity:number;date:number};
export type Media={id:string;filename:string;contentType:string;size:number;createdAt:number;alt:string;provider?:'firebase-storage'|'vercel-blob'|'supabase-storage'};
export const blankCopy:Copy={title:'',summary:'',body:''};
export const blankWine:Wine={producer:'',name:'',vintage:'',country:'',region:'',appellation:'',grapes:'',style:'',alcohol:'',production:''};
export const blankNotes:Notes={appearance:'',nose:'',palate:'',finish:'',overall:'',maturity:'',pairing:'',review:'',score:'',date:''};
export function newContent(section:Section='tech',type:string=OPTIONS[section][0],locale:Locale='en'):Content{return{id:'',section,type,slug:'',category:'',tags:'',sourceLocale:locale,copies:{en:{...blankCopy},it:{...blankCopy}},translationState:{en:'missing',it:'missing'},status:'draft',imageId:'',alt:'',createdAt:0,updatedAt:0,projectStatus:'',technologies:'',externalUrl:'',wine:{...blankWine},notes:{...blankNotes},privateNotes:'',inventoryId:'',illustrative:false}}
export function newInventory():Inventory{return{id:'',wine:{...blankWine},quantity:1,location:'',acquired:'',privateNotes:'',status:'in cellar',imageId:'',createdAt:0,updatedAt:0}}
export const slugify=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,85);
export const validSlug=(s:string)=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=85;
export const safeUrl=(url:string)=>{try{const p=new URL(url);return p.protocol==='https:'||p.protocol==='http:'?p.href:''}catch{return''}};
export function label(locale:Locale,en:string,it:string){return locale==='it'?it:en}
export const localized=(c:PublicContent,l:Locale)=>c.copies[l]??c.copies[l==='en'?'it':'en']??blankCopy;
export function contentPath(c:Pick<PublicContent,'section'|'type'|'category'|'slug'>,l:Locale){const root='/'+l+'/'+c.section;if(c.section==='enologia')return root+'/tastings/'+c.slug;if(c.section==='hospitality')return c.type==='guide-chapter'?root+'/guide/'+c.category+'/'+c.slug:root+'/journal/'+c.slug;return root+'/'+({project:'projects',experiment:'experiments','development-note':'journal'}[c.type]??'journal')+'/'+c.slug}
export const dateText=(v:number,l:Locale)=>new Intl.DateTimeFormat(l==='it'?'it-IT':'en-AU',{dateStyle:'medium'}).format(v);

export function bottleStyle(s:string){const v=s.toLowerCase();return v==='white'?'white':v==='sparkling'?'sparkling':v==='rosé'||v==='rose'?'rose':'red'}
export function fieldLabel(l:Locale,k:string){const names:Record<string,[string,string]>={producer:['Producer','Produttore'],name:['Name','Nome'],country:['Country','Paese'],region:['Region','Regione'],appellation:['Appellation','Denominazione'],vintage:['Vintage','Annata'],style:['Style','Stile'],grapes:['Grape varieties','Vitigni'],alcohol:['Alcohol','Alcol'],production:['Production','Produzione'],appearance:['Appearance','Aspetto'],nose:['Nose','Naso'],palate:['Palate','Palato'],finish:['Finish','Finale'],overall:['Overview','Valutazione'],maturity:['Maturity','Maturità'],pairing:['Pairing','Abbinamento']};const n=names[k];return n?label(l,n[0],n[1]):k}
export function typeLabel(l:Locale,k:string){const m:Record<string,[string,string]>={project:['Project','Progetto'],experiment:['Experiment','Esperimento'],'development-note':['Development note','Nota di sviluppo'],'guide-chapter':['Guide chapter','Capitolo guida'],'hospitality-article':['Journal article','Articolo diario'],tasting:['Tasting','Degustazione'],draft:['Draft','Bozza'],published:['Published','Pubblicato'],archived:['Archived','Archiviato'],'in cellar':['In cellar','In cantina'],opened:['Opened','Aperta'],consumed:['Consumed','Consumata'],'needs-review':['Needs review','Da revisionare'],outdated:['Outdated','Da aggiornare'],approved:['Approved','Approvata'],missing:['Missing','Mancante']};return m[k]?label(l,...m[k]):k}
