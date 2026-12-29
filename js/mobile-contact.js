/** Shows the fixed contact bar only while neither the top buttons nor the form are on screen. */
const bar = document.querySelector('.mobile-contact');
const areas = document.querySelectorAll('.f-hero .cta, #orcamento');

if (bar && areas.length && 'IntersectionObserver' in window) {
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => visible[isIntersecting ? 'add' : 'delete'](target));
    bar.hidden = visible.size > 0;
  });
  areas.forEach((area) => observer.observe(area));
}
