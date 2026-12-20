// Export locally-saved OW Academy applications as a CSV download.
// Usage: open any page of the site in your browser, open the console (F12),
// paste this whole file, and press Enter. A CSV file will download.
(function () {
  var list = [];
  try { list = JSON.parse(localStorage.getItem('ow_academy_applications') || '[]'); }
  catch (e) { console.error('Could not read applications:', e); return; }
  if (!list.length) { console.warn('No applications saved in this browser yet.'); return; }

  var cols = ['submittedAt','fullname','email','whatsapp','location','status','track','cohort','referral','consent','motivation'];
  var esc = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var rows = [cols.join(',')].concat(
    list.map(function (a) { return cols.map(function (c) { return esc(a[c]); }).join(','); })
  );
  var blob = new Blob([rows.join('\n')], { type: 'text/csv' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'ow-academy-applications-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  console.log('Exported ' + list.length + ' application(s).');
})();
