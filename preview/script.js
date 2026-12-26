'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const en = document.documentElement.lang === 'en';
const tr = (fr, english) => en ? english : fr;
const money = value => en ? '$' + value : value + '\u00a0$';
const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mast = $('.mast');
const toggle = $('.hamburger');
const links = $('#links');
const theme = $('.theme');

function setMenu(open) {
  mast.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  if (open) links.querySelector('a').focus({preventScroll:true});
}
toggle.onclick = () => setMenu(!mast.classList.contains('open'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mast.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
  if (event.key === 'Tab' && mast.classList.contains('open')) {
    if (!event.shiftKey && document.activeElement === toggle) {
      event.preventDefault();
      links.querySelector('a').focus();
    } else if (event.shiftKey && document.activeElement === links.querySelector('a')) {
      event.preventDefault();
      toggle.focus();
    }
  }
});
mast.addEventListener('focusout', event => {
  if (event.relatedTarget && !mast.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(min-width:831px)').onchange = () => setMenu(false);
const watched = $$('a[href^="#"]',links).map(link => [link, $(link.hash)]).filter(([,node]) => node);
const servicesLink = $('#links a');
const detailPage = !!$('.hero.detail');
function onScroll() {
  mast.classList.toggle('solid', scrollY > 60);
  if (detailPage) servicesLink.setAttribute('aria-current','location');
  for (const [link,node] of watched) {
    const box = node.getBoundingClientRect();
    if (box.top <= 110 && box.bottom > 110) {
      link.setAttribute('aria-current','location');
      if (detailPage) servicesLink.removeAttribute('aria-current');
    }
    else link.removeAttribute('aria-current');
  }
}
onScroll();
window.addEventListener('scroll', onScroll, {passive:true});
// Use translated fragments so links work in a new tab as well.
const languageLink = $('.lang');
const equivalent = {tarifs:'pricing',pricing:'tarifs',apropos:'about',about:'apropos'};
const landmarks = $$('main section[id], footer');
function syncLanguageLink() {
  const top = mast.offsetHeight + 16;
  const here = landmarks.filter(el => el.getBoundingClientRect().top <= top).at(-1);
  languageLink.hash = !here || here.id === 'accueil' ? '' : equivalent[here.id] || here.id;
}
syncLanguageLink();
window.addEventListener('scroll',syncLanguageLink,{passive:true});
languageLink.addEventListener('click', () => {
  if (!languageLink.hash) return;
  const here = landmarks.find(el => (equivalent[el.id] || el.id) === languageLink.hash.slice(1));
  if (!here) return;
  const box = here.getBoundingClientRect();
  const fraction = Math.max(0,(mast.offsetHeight - box.top)/box.height);
  try { sessionStorage.setItem('ardence-position',JSON.stringify([languageLink.href,fraction,Date.now()])); } catch {}
});
try {
  const saved = JSON.parse(sessionStorage.getItem('ardence-position'));
  sessionStorage.removeItem('ardence-position');
  if (saved && saved[0] === location.href && Date.now()-saved[2]<15000) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) window.addEventListener('load', () => {
      const box = target.getBoundingClientRect();
      window.scrollBy({top:box.top + box.height*saved[1] - mast.offsetHeight,behavior:'instant'});
    },{once:true});
  }
} catch {}
function updateTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  $('span',theme).textContent = dark ? tr('Mode clair','Light mode') : tr('Mode sombre','Dark mode');
}
updateTheme(document.documentElement.dataset.theme === 'dark');
theme.onclick = () => {
  updateTheme(document.documentElement.dataset.theme !== 'dark');
  try { localStorage.setItem('ardence-theme', document.documentElement.dataset.theme); } catch {}
};

const video = $('video');
if (video) {
  let wantsMotion = !lessMotion.matches && !navigator.connection?.saveData;
  let visible = true;
  function playback() {
    if (!wantsMotion || !visible || document.hidden || $('#viewer').open) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = matchMedia('(max-width: 768px)').matches
      ? video.dataset.mobile : video.dataset.src;
    video.muted = true;
    video.play().catch(() => {});
  }
  video.onerror = () => {
    video.hidden = true;
    $('.hero').style.background = 'center / cover url("' + video.poster + '")';
  };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; playback(); }).observe(video);
  lessMotion.onchange = () => { wantsMotion = !lessMotion.matches; playback(); };
  document.addEventListener('visibilitychange', playback);
  $('#viewer').addEventListener('close', playback);
  playback();
}

// The same collection powers the inline photo carousel and the modal viewer.
const albums = JSON.parse($('#photos').textContent);
const viewer = $('#viewer');
let photos = [], current = 0;
const wrap = (i, list) => (i + list.length) % list.length;
function changePhoto(i) {
  current = wrap(i,photos);
  const [src,caption] = photos[current];
  const picture = $('img',viewer);
  picture.alt = caption;
  picture.onload = () => fadePhoto(picture);
  picture.src = src;
  const count = document.createElement('span');
  count.textContent = (current+1) + ' / ' + photos.length;
  $('.viewer-caption').replaceChildren(count,caption);
}
$$('[data-album]').forEach(button => {
  button.onclick = () => {
    photos = albums[button.dataset.album];
    changePhoto(Number(button.dataset.start || 0));
    video?.pause();
    viewer.showModal();
  };
});
$('.dismiss').onclick = () => viewer.close();
$$('[data-move]').forEach(b => b.onclick = () => changePhoto(current+Number(b.dataset.move)));
viewer.onkeydown = event => {
  if (event.key === 'ArrowRight') changePhoto(current+1);
  if (event.key === 'ArrowLeft') changePhoto(current-1);
};
viewer.onclick = event => { if (event.target.classList.contains('viewer-content')) viewer.close(); };
function fadePhoto(img) {
  if (!lessMotion.matches) img.animate([{opacity:.45},{opacity:1}],{duration:240,easing:'ease-out'});
}
function swipe(node,move) {
  let start;
  node.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  node.addEventListener('touchcancel', () => { start = null; });
  node.addEventListener('touchend', e => {
    if (!start) return;
    const dx = start.clientX-e.changedTouches[0].clientX;
    const dy = start.clientY-e.changedTouches[0].clientY;
    start = null;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) {
      if (e.cancelable) e.preventDefault();
      move(Math.sign(dx));
    }
  },{passive:false});
}
swipe(viewer,step => changePhoto(current+step));
$$('.pictures').forEach(grid => {
  const buttons = $$('[data-album]',grid);
  const list = albums[buttons[0].dataset.album];
  swipe(grid,step => {
    buttons.forEach(button => {
      const i = wrap(Number(button.dataset.start)+step,list);
      const [src,caption] = list[i];
      button.dataset.start = i;
      button.setAttribute('aria-label',caption);
      const img = $('img',button);
      img.onload = () => fadePhoto(img);
      img.alt = caption;
      img.src = src;
    });
  });
});
if (!lessMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      reveal.unobserve(entry.target);
      if (!lessMotion.matches && entry.boundingClientRect.top > 0)
        entry.target.animate([{opacity:.45,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
          {duration:460,easing:'cubic-bezier(.2,.65,.3,1)'});
    }
  });
  $$('.tile-photo,.inset,.duo,.pictures button').forEach(el => reveal.observe(el));
}
$$('[data-slide]').forEach(b => b.onclick = () => {
  const portrait = $('.portrait');
  const index = wrap(Number(portrait.dataset.start) + Number(b.dataset.slide), albums.summer);
  portrait.dataset.start = index;
  const [src, caption] = albums.summer[index];
  $('img',portrait).src = src;
  $('img',portrait).alt = caption;
  $('.caption span').textContent = caption;
});

// Dinner estimator. The optional pairing is a single fee for the party.
const form = $('#inquiry');
const fields = form.elements;
const estimate = $('.estimate');
const party = $('#party');
const rates = estimate && JSON.parse(estimate.dataset.rates);
let selectedEstimate = null;
let carriedWine = null;
const calculate = (guests, courses, wine) => {
  const price = rates[guests <= 6 ? 0 : guests <= 9 ? 1 : 2][courses - 4];
  return {guests, courses, wine, price, total:guests*price+(wine?25:0)};
};
function updatePrice() {
  const guests = Number(party.value);
  const courses = Number($('input[name=n-courses]:checked').value);
  const result = calculate(guests,courses,$('#wine').checked);
  $('[data-add="-1"]').disabled = guests <= 4;
  $('[data-add="1"]').disabled = guests >= 12;
  const sum = $('#sum');
  if (sum.textContent !== money(result.total)) {
    sum.textContent = money(result.total);
    if (!lessMotion.matches) sum.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:200});
  }
  $('#subtotal').textContent = guests + ' × ' + money(result.price) + (result.wine ? ' + ' + money(25) : '');
  return result;
}
function brief(q) {
  return q.guests + tr(' convives · ',' guests · ') + q.courses + tr(' services',' courses') +
    (q.wine ? tr(' · accords',' · pairings') : '') + ' · ' + money(q.total);
}
function showEstimate(q) {
  selectedEstimate = q;
  carriedWine = q ? q.wine : null;
  $('.carried').hidden = !q;
  $('.carried span').textContent = q ? brief(q) : '';
}
function edit() {
  $('.review').hidden = true;
  form.hidden = false;
}
if (estimate) {
  $$('[data-add]').forEach(button => button.onclick = () => {
    party.value = Number(party.value) + Number(button.dataset.add);
    updatePrice();
  });
  estimate.onchange = updatePrice;
  updatePrice();
  $('.estimate-cta').onclick = () => {
    edit();
    const quote = updatePrice();
    fields.type.value = '1';
    fields.guests.value = quote.guests;
    fields.courses.value = quote.courses;
    updateFields();
    showEstimate(quote);
  };
}
$('.carried button').onclick = () => { showEstimate(null); fields.courses.value=''; };
function updateFields() {
  const dinner = fields.type.value === '1';
  fields.guests.min = dinner ? '4' : '1';
  $('#course-field').hidden = !dinner;
  fields.courses.disabled = !dinner;
  if (!dinner) return showEstimate(null);
  if (carriedWine === null) return;
  const n = Number(fields.guests.value), c = Number(fields.courses.value);
  if (dinner && n>=4 && n<=12 && Number.isInteger(n) && c>=4 && c<=7) {
    showEstimate(calculate(n,c,carriedWine));
  } else {
    // Keep the pairing choice while the guest count is being retyped.
    selectedEstimate = null;
    $('.carried').hidden = true;
    $('.carried span').textContent = '';
  }
}
form.oninput = updateFields;
updateFields();
function localDate() {
  const d = new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
fields.day.min = localDate();
$$('.event').forEach(ev => { ev.hidden = ev.dataset.date < localDate(); });
fields.reply.oninput = () => fields.reply.setCustomValidity('');
fields.namedItem('name').oninput = () => fields.namedItem('name').setCustomValidity('');
form.onsubmit = event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  const reply = values.reply.trim();
  const digits = reply.replace(/\D/g,'');
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(reply) ||
    (/^\+?[\d .()-]+$/.test(reply) && digits.length>=7 && digits.length<=15);
  if (!valid) fields.reply.setCustomValidity(tr('Indiquez un courriel ou un numéro de téléphone valide.','Enter a valid email address or phone number.'));
  if (!values.name.trim()) fields.namedItem('name').setCustomValidity(tr('Indiquez votre nom.','Enter your name.'));
  if (!form.reportValidity()) return;
  const list = $('.review dl');
  list.replaceChildren();
  for (const [k,value] of Object.entries(values)) {
    if (!value.trim()) continue;
    const field=fields.namedItem(k);
    const term=document.createElement('dt'), answer=document.createElement('dd');
    term.textContent = field.labels[0].firstChild.textContent;
    answer.textContent = field.selectedOptions ? field.selectedOptions[0].textContent : value;
    list.append(term,answer);
  }
  if (selectedEstimate) {
    const row = document.createElement('dt');
    row.textContent = tr('Estimation','Estimate');
    const value = document.createElement('dd');
    value.textContent = brief(selectedEstimate);
    list.append(row,value);
  }
  const dinner = values.type === '1';
  const draft = form.dataset.preview === 'true';
  $('.route').textContent = dinner
    ? (draft ? tr('Sur le site publié, Google Forms confirmera la réception.','On the live site, Google Forms will confirm receipt.')
             : tr('Google Forms affichera le résultat de l’envoi.','Google Forms will show the result of your submission.'))
    : (draft ? tr('Sur le site publié, vous pourrez ouvrir cette demande dans votre messagerie.','On the live site, you can open this inquiry in your email app.')
             : tr('Envoyez le brouillon dans votre messagerie. Vous pouvez aussi copier ces détails et les envoyer à infoardence@gmail.com.', 'Send the draft in your email app, or copy the details and email infoardence@gmail.com.'));
  if ($('#send')) $('#send').firstChild.textContent = dinner
    ? tr('Envoyer ma demande','Send request') : tr('Ouvrir le courriel','Open email draft');
  $('.review').hidden = false;
  form.hidden = true;
  $('.review').focus();
};
$('#edit').onclick = () => { edit(); fields.namedItem('name').focus(); };

// A local preview has no send control. In production only Google Forms can confirm delivery.
if (form.dataset.preview === 'false' && $('#send')) {
  $('#send').onclick = () => {
    const v = Object.fromEntries(new FormData(form));
    if (v.type !== '1') {
      const body = $$('.review dt').map(dt => dt.textContent + ' — ' + dt.nextElementSibling.textContent).join('\r\n');
      const subject = 'Ardence · ' + fields.type.selectedOptions[0].textContent;
      location.href = 'mailto:infoardence@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      return;
    }
    const [year,month,day] = v.day.split('-');
    const payload = {
      1664952927: v.name, 1792492019:v.reply, 747853290:v.place,
      '1447117014_year':year, '1447117014_month':Number(month), '1447117014_day':Number(day),
      1216089138:Number(v.guests)>12?'13+':Number(v.guests)>=4?v.guests:'',
      1974403019:v.courses || '',
      454825650:[fields.type.selectedOptions[0].textContent, v.guests+' pers.', selectedEstimate && brief(selectedEstimate)].filter(Boolean).join(' / '),
      253551984:v.allergies.trim() || 'À confirmer',89597512:v.notes.trim() || 'À confirmer',
      2038325141:v.spice
    };
    const post = document.createElement('form');
    post.method='POST';
    post.action='https://docs.google.com/forms/d/e/1FAIpQLSdQaS5m3HCcvg9p-InmpPHsip3_pwdD4vsGW3D1k7qZF-ph6w/formResponse';
    for (const [key,value] of Object.entries(payload)) {
      if (!value) continue;
      const input=document.createElement('input');
      input.type='hidden';
      input.name='entry.' + key;
      input.value=value;
      post.append(input);
    }
    document.body.append(post);
    post.submit();
    post.remove();
  };
}
