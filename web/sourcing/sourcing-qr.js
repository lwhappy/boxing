/**
 * SilentJab Sourcing — shared WhatsApp QR component
 * ---------------------------------------------------
 * Any element with [data-sourcing-qr] on a /sourcing/ page is
 * filled with a QR contact card built from window.SOURCING.
 * Contact details live in sourcing-config.js (edit there only).
 * Runs on DOMContentLoaded so it works whether loaded in <head>
 * or at the end of <body>.
 */
(function () {
  function render() {
    var c = window.SOURCING || {};
    var img = c.qrImage || '/assets/img/whatsapp-qr.jpg';
    var name = c.qrName || 'Uncle Run';
    var hint = c.qrHint || 'Scan with your WhatsApp camera to get my number';

    var html =
      '<div class="wa-qr-card">' +
        '<a class="wa-qr-img" href="' + img + '" target="_blank" rel="noopener" aria-label="Open WhatsApp QR code full size">' +
          '<img src="' + img + '" alt="WhatsApp QR code — scan to contact ' + name + '" loading="lazy" />' +
        '</a>' +
        '<div class="wa-qr-meta">' +
          '<strong>Scan to chat with ' + name + '</strong>' +
          '<span>' + hint + '</span>' +
          '<span class="wa-qr-loc">Based in Shenzhen, China · replies fast</span>' +
        '</div>' +
      '</div>';

    document.querySelectorAll('[data-sourcing-qr]').forEach(function (el) {
      el.innerHTML = html;
      el.classList.add('wa-qr-slot');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
