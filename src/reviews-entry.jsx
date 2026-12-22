import React, { useState, useEffect } from 'react';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../js/supabase-config.js';
import { createRoot } from 'react-dom/client';
import Stack from './Stack';
import GradientBlinds from './GradientBlinds';

// Добавляйте отзывы в этот массив; avatar необязателен.
const initialReviews = [{ name: 'Кирилл Шугалей', avatar: 'assets/L495QlBklb22ym3kqERKDSxzIPNTzMrTkJLPD3knGm-Qkl9syOqFyDBzdYzn6HGk4Nz0sruUkhwyOQfD86_eK14QGl7gyw.jpg', text: 'Обратился к дизайнеру за баннером для Авито под ремонт квартир — сделал реально круто. С первого раза понял задачу, предложил нормальные идеи, а не «давай просто красиво». Баннер получился цепляющий, выглядит дороже, чем стоит, и отлично вписался в нишу. Работать было легко: быстро, по делу, без лишней воды. Рекомендую, если нужен дизайн, который продаёт, а не просто радует глаз 👍' }, { name: 'Александр Катков', role: 'Основатель «Цифры»', avatar: 'assets/xdR_baZ3OpHqRoJr28llz7f3OTfcQtyiG2kWqxyduBdMeKTLuP0iHNaFmETl7qsgcolX2QdKHaFCDSEkwc6XGERI.jpg', text: 'Отличный подход, быстро включается в работу, цена соответствует рабочему времени ✅ Всегда на связи. Рекомендую к сотрудничеству 🤝' }];

function Reviews() {
  const [reviews, setReviews] = useState(initialReviews);
  useEffect(() => { const headers={apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${SUPABASE_PUBLISHABLE_KEY}`},settingsPromise=window.portfolioVisibilitySettings?Promise.resolve(window.portfolioVisibilitySettings):window.portfolioDataPromise?window.portfolioDataPromise.then(data=>data.siteSettings||{}):fetch(`${SUPABASE_URL}/rest/v1/portfolio_content?select=payload&id=eq.main`,{headers,cache:'no-store'}).then(response=>response.ok?response.json():[]).then(rows=>rows[0]?.payload?.siteSettings||{});Promise.all([fetch(`${SUPABASE_URL}/rest/v1/reviews?select=*&order=created_at.asc`,{headers,cache:'no-store'}),settingsPromise]).then(async([reviewsResponse,settings])=>{if(!reviewsResponse.ok)throw Error('Reviews unavailable');const reviews=await reviewsResponse.json(),hidden=new Set((settings.hiddenReviews||[]).map(String));setReviews(reviews.filter(review=>!hidden.has(String(review.id))));}).catch(console.warn); }, []);
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const renderCard = (review, measure = false) => {
    const parts = review.text.match(/^(.{0,140}?(?:[.!?](?:\s|$)|$))(.*)$/s);
    const preview = parts ? parts[1].trim() : review.text;
    const rest = parts ? parts[2].trim() : '';
    return <article className="review-card" key={review.id || review.name} style={{background: review.colors?.base || "#202124"}}>
      {!measure && <div className="review-gradient" aria-hidden="true"><GradientBlinds gradientColors={[review.colors?.color1 || '#55575c',review.colors?.color2 || '#777a80',review.colors?.color3 || '#484a4f']} lightColor={review.colors?.light || '#999ca2'} angle={0} blindCount={16} blindMinWidth={42} spotlightRadius={.58} spotlightOpacity={.38} shine={.2} relief={.24} glow={.14} sway={.2} speed={1.1} hoverTilt={.45} clickEffect="none" interactive={false} idle="drift" noise={.025} /></div>}
      <div className="review-author">{review.avatar ? <img src={review.avatar} alt="" /> : <span className="review-avatar" aria-hidden="true">{review.name.split(' ').map(part => part[0]).join('')}</span>}<div className="review-author-details"><strong>{review.name}</strong>{review.role && <span>{review.role}</span>}</div></div>
      <p className="review-preview">{preview}</p>
      {rest && <><div className={`review-text ${expanded ? 'is-open' : ''}`}><div className="review-text-inner">{rest}</div></div><button className="review-more" type="button" tabIndex={measure ? -1 : undefined} aria-expanded={expanded} onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); setExpanded(value => !value); }}>{expanded ? 'Свернуть' : 'Показать больше'}</button></>}
    </article>;
  };
  if (!reviews.length) return null;
  const cards = reviews.map(review => renderCard(review));
  return <div className="reviews-wrap"><div className="reviews-stack"><div className="reviews-stack-measure" aria-hidden="true">{renderCard(reviews[active], true)}</div><Stack cards={cards} layout="fan" radius={24} visible={3} shadow={false} sendToBackOnClick onChange={index => { setActive(index); setExpanded(false); }} /></div></div>;
}

createRoot(document.getElementById('reviewsRoot')).render(<Reviews />);
