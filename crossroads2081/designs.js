const stationDialog = document.getElementById('station-dialog');
if (stationDialog && typeof stationDialog.showModal === 'function') {
  document.querySelectorAll('[data-open-station]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      stationDialog.showModal();
    });
  });
}
