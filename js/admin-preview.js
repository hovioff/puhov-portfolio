import {customPreview,previewSlides,previewSources} from './catalog-preview.js?v=1';

export function createPreviewEditor(root,saveDraft){
  const strip=root?.querySelector('[data-order]');
  const library=root?.querySelector('[data-library]');
  const status=root?.querySelector('[data-preview-status]');
  let manual=null,available=[],ordered=null,dragFrom=null,model={};

  function open(blocks,previewImage,record){
    const first=blocks.find(block=>block.type==='carousel'&&block.slides?.length);
    if(first&&Array.isArray(record?.catalogSlideIndexes))first.catalogSlideIndexes=record.catalogSlideIndexes.slice();
    model={blocks,previewImage};
    manual=customPreview({...model,catalogPreview:record?.catalogPreview});
    ordered=null;
    if(strip)strip.scrollLeft=0;
    if(root)root.querySelector('details').open=false;
  }

  function refresh(blocks,previewImage){
    if(manual&&model.previewImage&&previewImage&&model.previewImage!==previewImage){
      manual=manual.map(image=>image===model.previewImage?previewImage:image);
    }
    model={blocks,previewImage};
    const sources=previewSources(model);
    const changed=sources.length!==available.length||sources.some(({image,label},i)=>
      image!==available[i].image||label!==available[i].label||(image.previewSrc||image.src)!==available[i].url);
    available=sources.map(item=>({...item,url:item.image.previewSrc||item.image.src}));
    const present=new Set(available.map(item=>item.image));
    if(manual)manual=manual.filter(image=>present.has(image));
    const next=manual??previewSlides(model);
    if(ordered!==null&&!changed&&ordered.length===next.length&&next.every((image,i)=>image===ordered[i]))return;
    ordered=next;
    if(root)draw(changed);
  }

  // Track the actual image objects while editing, even if blocks are moved.
  function serialize(blocks,previewImage){
    if(!manual)return undefined;
    const keys=new Map(previewSources({blocks,previewImage}).map(({image,key})=>[image,key]));
    return manual.map(image=>keys.get(image)).filter(Boolean);
  }
  function thumb(image){
    const img=new Image();
    img.alt='';
    img.draggable=false;
    img.decoding='async';
    img.loading='lazy';
    img.src=image.previewSrc||image.src;
    return img;
  }
  function button(action,label,text,disabled=false){
    const el=document.createElement('button');
    el.type='button';
    el.dataset.action=action;
    el.title=label;
    el.setAttribute('aria-label',label);
    el.textContent=text;
    el.disabled=disabled;
    return el;
  }
  function draw(changed){
    const left=strip.scrollLeft;
    strip.replaceChildren(...ordered.map((image,i)=>{
      const item=document.createElement('div');
      item.className='catalog-preview-tile';
      item.draggable=true;
      item.dataset.orderIndex=i;
      const number=document.createElement('span');
      number.textContent=i===0?'Обложка':i+1;
      const controls=document.createElement('div');
      controls.append(button('left','Передвинуть фото '+(i+1)+' влево','←',!i),
        button('right','Передвинуть фото '+(i+1)+' вправо','→',i===ordered.length-1),
        button('remove','Убрать фото '+(i+1)+' из превью','×'));
      item.append(thumb(image),number,controls);
      return item;
    }));
    strip.scrollLeft=left;
    if(changed)library.replaceChildren(...available.map(({image,label},i)=>{
      const b=button('toggle',label,'');
      b.dataset.source=i;
      const badge=document.createElement('span');
      b.append(thumb(image),badge);
      return b;
    }));
    const positions=new Map(ordered.map((image,i)=>[image,i+1]));
    available.forEach(({image},i)=>{
      const b=library.children[i];
      b.setAttribute('aria-pressed',String(positions.has(image)));
      b.lastChild.textContent=positions.get(image)||'+';
    });
    status.textContent=available.length
      ?ordered.length?'Выбрано '+ordered.length+' из '+available.length:'Выберите хотя бы одно фото для обложки'
      :'Сначала добавьте изображения в проект';
    root.querySelector('[data-action=clear]').disabled=!ordered.length;
    root.querySelector('details').hidden=!available.length;
    root.querySelector('[data-action="reset"]').disabled=!manual;
  }
  function change(next,focus){
    manual=next;
    ordered=manual??previewSlides(model);
    draw(false);
    saveDraft();
    if(focus!=null)strip.children[focus]?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function move(from,to){
    if(from===to||from<0||to<0||to>=ordered.length)return;
    const next=ordered.slice();
    next.splice(to,0,...next.splice(from,1));
    change(next,to);
  }
  if(!root)return {open,refresh,serialize};
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-action]');
    if(!b)return;
    const action=b.dataset.action,i=Number(b.closest('[data-order-index]')?.dataset.orderIndex);
    if(action==='reset')change(null);
    if(action==='clear'){
      change([]);
      root.querySelector('details').open=true;
    }
    if(action==='remove')change(ordered.filter((_,j)=>j!==i));
    if(action==='left'||action==='right')move(i,i+(action==='left'?-1:1));
    if(action==='toggle'){
      const image=available[b.dataset.source].image;
      const adding=!ordered.includes(image);
      change(adding?[...ordered,image]:ordered.filter(x=>x!==image));
      library.children[b.dataset.source]?.focus({preventScroll:true});
      if(adding)strip.scrollLeft=strip.scrollWidth;
    }
  });
  strip.addEventListener('dragstart',e=>{
    const tile=e.target.closest('[data-order-index]');
    if(!tile)return;
    dragFrom=Number(tile.dataset.orderIndex);
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',String(dragFrom));
  });
  strip.addEventListener('dragover',e=>{if(dragFrom!==null)e.preventDefault();});
  strip.addEventListener('drop',e=>{
    const tile=e.target.closest('[data-order-index]');
    if(!tile||dragFrom===null)return;
    e.preventDefault();
    move(dragFrom,Number(tile.dataset.orderIndex));
    dragFrom=null;
  });
  strip.addEventListener('dragend',()=>{dragFrom=null;});
  return {open,refresh,serialize};
}
