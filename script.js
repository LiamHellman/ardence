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

const inquiry = $('#inquiry');
const responsePanel = $('#response');
const bookingDate = $('input[type=date]',inquiry);
const now = new Date();
bookingDate.min = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
function showBooking() {
  responsePanel.hidden = true;
  inquiry.hidden = false;
}
$$('[data-menu]').forEach(link => link.addEventListener('click', () => {
  showBooking();
  $('#service').selectedIndex = Number(link.dataset.menu);
}));
$('#back-form').onclick = () => {
  showBooking();
  inquiry.querySelector('input').focus();
};
// Google Forms uses separate date and time components.
inquiry.addEventListener('formdata', event => {
  const data = event.formData;
  for (const [field,parts] of [[bookingDate,['year','month','day']],[$('input[type=time]',inquiry),['hour','minute']]]) {
    const values = field.value.split(/[-:]/);
    data.delete(field.name);
    parts.forEach((part,i) => data.set(field.name+'_'+part,values[i]));
  }
});
const sendBooking = $('button[type=submit]', inquiry);
const bookingError = $('#booking-error');
sendBooking.disabled = false;
inquiry.addEventListener('submit', async event => {
  event.preventDefault();
  if (sendBooking.disabled) return;
  sendBooking.disabled = true;
  const label = sendBooking.textContent;
  sendBooking.textContent = tr('Envoi en cours…','Sending…');
  bookingError.hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    // The cross-origin response is opaque. Never claim the reservation is confirmed.
    await fetch(inquiry.action, {
      method:'POST', mode:'no-cors', credentials:'omit', referrerPolicy:'no-referrer',
      body:new URLSearchParams(new FormData(inquiry)), signal:controller.signal
    });
    inquiry.reset();
    inquiry.hidden = true;
    responsePanel.hidden = false;
    responsePanel.focus({preventScroll:true});
    responsePanel.scrollIntoView({block:'start'});
  } catch {
    bookingError.textContent = tr(
      'Envoi non vérifié. Vérifiez votre connexion ou écrivez-nous à infoardence@gmail.com.',
      'We couldn’t verify your request. Check your connection or email infoardence@gmail.com.'
    );
    bookingError.hidden = false;
  } finally {
    clearTimeout(timeout);
    sendBooking.textContent = label;
    sendBooking.disabled = false;
  }
});
