const paths = {
  flag: '<path d="M5 21V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M9 15l2 2 4-4"/>',
  volume: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  moon: '<path d="M20.5 14.3A9 9 0 0 1 9.7 3.5a9 9 0 1 0 10.8 10.8Z"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  expand: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/>',
  grid: '<g fill="currentColor" stroke="none"><rect x="2.5" y="2.5" width="8.3" height="8.3" rx="2.3"/><rect x="13.2" y="2.5" width="8.3" height="8.3" rx="2.3"/><rect x="2.5" y="13.2" width="8.3" height="8.3" rx="2.3"/><rect x="13.2" y="13.2" width="8.3" height="8.3" rx="2.3"/></g>',
  down: '<path d="m5 9 7 7 7-7" stroke-width="3"/>',
  retry: '<path d="M4 4v6h6M4.5 9.5a8 8 0 1 1 .3 6" stroke-width="2.8"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  next: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  watch: '<path d="m7 4 13 8-13 8Z" fill="currentColor"/>',
  video: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10l6-4v12l-6-4z"/>',
  share:
    '<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 11 7-4M8 13l7 4"/>',
  star: '<path d="M12 2 15 8.2 22 9.3 17 14.4 18.2 21.3 12 18.2 5.8 21.3 7 14.4 2 9.3 9 8.2Z" fill="currentColor" stroke-width="2"/>',
  duck: '<g stroke="none"><path fill="#ff9a14" d="M15 10 23 8Q24 13 16 13Z"/><path fill="#ffcb16" d="M17.6 11.6A5.8 5.8 0 1 0 10 11Q7 13 2 9C0 20 7 22 13 21Q25 19 17.6 11.6"/><path fill="#ffad00" d="M4 13Q7 20 13 16C12 13 9 15 4 13"/><circle fill="#172844" cx="16" cy="6.6" r="1.25"/><path stroke="white" stroke-width="1.2" d="M10 6q.6-2 3-2.4"/></g>',
};
export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24">' + paths[name] + '</svg>';
}
export function stars(n) {
  return [1, 2, 3]
    .map((i) => '<i class="' + (i <= n ? 'earned' : '') + '">' + icon('star') + '</i>')
    .join('');
}
