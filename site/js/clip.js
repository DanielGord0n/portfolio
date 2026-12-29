// The TellTours recording follows the colour scheme and plays only while it is on screen.
const clip = document.getElementById('clip');
const button = document.getElementById('clip-toggle');
const dark = matchMedia('(prefers-color-scheme: dark)');
let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible = false;

function source() {
  const base = dark.matches ? '/media/arrive' : '/media/arrive-light';
  clip.poster = `${base}-poster.webp`;
  clip.src = clip.canPlayType('video/webm; codecs="vp9"') ? `${base}.webm` : `${base}.mp4`;
}
const label = () => { button.textContent = clip.paused ? 'Play' : 'Pause'; };
const sync = () => { if (visible && wanted) clip.play().catch(() => {}); else clip.pause(); };

source();
label();
button.hidden = false;
dark.addEventListener('change', () => { source(); sync(); });
clip.addEventListener('play', label);
clip.addEventListener('pause', label);
button.addEventListener('click', () => { wanted = clip.paused; sync(); });
new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.4 }).observe(clip);
