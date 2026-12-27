// References are relative to the saved block list, so uploads can replace data URLs.
export function previewSources({blocks=[],previewImage}){
  const result=[];
  const add=(image,key,label)=>{
    if(image?.src||image?.previewSrc)result.push({image,key,label});
  };
  add(previewImage,'cover','Загруженное превью');
  let carousel=0,photo=0;
  blocks.forEach((block,i)=>{
    if(block.type==='image')add(block,'image:'+i,'Изображение '+(++photo));
    if(block.type==='carousel'){
      carousel++;
      (block.slides||[]).forEach((image,j)=>add(image,'slide:'+i+':'+j,'Карусель '+carousel+', фото '+(j+1)));
    }
  });
  return result;
}

export function customPreview(project){
  if(!Array.isArray(project.catalogPreview))return null;
  const sources=new Map(previewSources(project).map(({key,image})=>[key,image]));
  return [...new Set(project.catalogPreview)].map(key=>sources.get(key)).filter(Boolean);
}

export function previewSlides(project){
  const custom=customPreview(project);
  if(custom?.length)return custom;
  const first=project.blocks?.find(b=>b.type==='carousel'&&b.slides?.length);
  const source=project.slides?.length?project.slides:first?.slides||[];
  const indexes=project.catalogSlideIndexes??first?.catalogSlideIndexes;
  const selected=Array.isArray(indexes)&&indexes.length?new Set(indexes.map(Number)):null;
  const valid=source.filter(item=>item?.previewSrc||item?.src);
  const chosen=selected?source.filter((item,i)=>selected.has(i)&&(item?.previewSrc||item?.src)):valid;
  const slides=chosen.length?chosen:valid;
  // Legacy projects used the last selected image as the cover.
  if(slides.length>1)slides.unshift(slides.pop());
  if(!slides.length)return previewSources(project).slice(0,1).map(item=>item.image);
  return slides;
}
