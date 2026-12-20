(() => {
  const clock = document.getElementById('local-clock');
  const locale = document.documentElement.lang || 'en';
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const timeFormat = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
  const zoneFormat = new Intl.DateTimeFormat(locale, { hour: 'numeric', timeZoneName: 'short' });
  function update() {
    const now = new Date();
    const zone = zoneFormat.formatToParts(now).find(part => part.type === 'timeZoneName')?.value;
    clock.textContent = dateFormat.format(now) + ' · ' + timeFormat.format(now);
    clock.dateTime = now.toISOString();
    clock.title = zone ? 'Local date and time (' + zone + ')' : 'Local date and time';
    clock.hidden = false;
  }
  update();
  setInterval(update, 1000 * 15);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
})();
