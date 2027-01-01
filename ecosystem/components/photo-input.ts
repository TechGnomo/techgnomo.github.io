'use client';

import {UPLOAD_LIMIT} from '@/lib/media-provider';

function loadImage(file:File):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};
    img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('This photo format could not be opened. Choose a JPG, PNG or WebP image.'))};
    img.src=url;
  });
}
function jpeg(canvas:HTMLCanvasElement,quality:number):Promise<Blob>{
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not prepare photo')),'image/jpeg',quality));
}
/** Convert large phone photos before they hit the 4.5 MB serverless request
 * limit. The server validates and strips metadata again independently. */
export async function preparePhoto(file:File):Promise<File>{
  if(file.size<=UPLOAD_LIMIT&&['image/jpeg','image/png','image/webp'].includes(file.type))return file;
  if(!file.type.startsWith('image/')&&file.type!=='')throw Error('Choose a photo');
  if(file.size>40*1024*1024)throw Error('Choose a photo smaller than 40 MB');
  const img=await loadImage(file);
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>80_000_000)throw Error('Photo dimensions are too large');
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,1600/img.naturalWidth,1600/img.naturalHeight);
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Photo processing unavailable');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  let output=await jpeg(canvas,.82);
  if(output.size>UPLOAD_LIMIT)output=await jpeg(canvas,.60);
  if(output.size>UPLOAD_LIMIT)throw Error('Photo could not be compressed below 3.5 MB');
  const base=(file.name.replace(/\.[^.]+$/,'')||'photo').slice(0,100);
  return new File([output],base+'.jpg',{type:'image/jpeg'});
}
