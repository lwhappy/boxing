/**
 * SilentJab Sourcing — shared contact config
 * -----------------------------------------------------
 * EDIT THIS ONE FILE to change the "Get a quote" contact
 * details on every /sourcing/ page. All sourcing pages load
 * this file. Every CTA button reads from window.SOURCING.
 *
 * whatsapp: leave as '' to hide the WhatsApp button.
 *           Otherwise use full international format, e.g. '+234 800 123 4567'
 */
window.SOURCING = {
  whatsapp: '',                    // e.g. '+234 800 123 4567' — blank hides the WhatsApp button
  whatsappText: 'Chat on WhatsApp',
  email: 'contact@silentjab.com',  // replace with your sourcing email
  responseTime: 'within 24 hours',
  // WhatsApp QR code image — used on every /sourcing/ page.
  // Paths are absolute from the site root so they work at any directory depth.
  qrImage: '/assets/img/whatsapp-qr.jpg',
  qrName: 'Uncle Run',
  qrHint: 'Scan with your WhatsApp camera to get my number'
};
