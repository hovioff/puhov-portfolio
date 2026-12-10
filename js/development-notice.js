const notice = document.querySelector('#developmentNotice');
const closeNotice = document.querySelector('#developmentNoticeClose');

closeNotice?.addEventListener('click', () => {
  notice.classList.add('is-closing');
  closeNotice.disabled = true;
  const finish = () => notice.remove();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
  else {
    notice.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 600);
  }
});
