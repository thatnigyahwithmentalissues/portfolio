/*
  Everything about the salon lives here. The website and the booking server both read this file.
  To rebrand: edit this file, src/styles/tokens.css and the photos in src/assets/images.
  Never put staff phone numbers or calendar addresses here: this file is public. They go in the server's secrets.
*/
export const salon = {
  name: 'VELORA',
  tagline: 'Hair, shaves and skin',
  description: 'Choose your service, your barber and a free time. Pay at the salon after your visit.',
  sampleNotice: 'Sample website. VELORA is a fictional salon. Its prices, address, staff and phone number are examples.',
  phone: '+91 00000 00000',
  phoneHref: 'tel:+910000000000',
  whatsapp: '910000000000',
  address: ['No. 00, Sample Road, ground floor', 'Example Nagar, Guwahati 781000'],
  landmark: 'Next to the pharmacy, two shops after the bus stop. Two-wheeler parking in front.',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Guwahati',
  // 0 = Sunday. 24-hour India time. An empty list means closed.
  hours: {
    0: [['09:00', '20:00']],
    1: [['10:00', '20:00']],
    2: [],
    3: [['10:00', '20:00']],
    4: [['10:00', '20:00']],
    5: [['10:00', '20:00']],
    6: [['09:00', '20:00']],
  },
  bookingDays: 14, // how far ahead people can book
  noticeMinutes: 30, // earliest booking from now
};

// mins must be a multiple of 15
export const services = [
  { id: 'cut', group: 'Hair', name: 'Haircut', detail: 'Wash and styling included', price: 250, mins: 30 },
  { id: 'long', group: 'Hair', name: 'Long haircut', detail: 'Below the shoulder', price: 450, mins: 45 },
  { id: 'kids', group: 'Hair', name: 'Kids haircut', detail: 'Under 10 years', price: 180, mins: 30 },
  { id: 'colour', group: 'Hair', name: 'Root colour', detail: 'Ammonia-free, patch test first', price: 900, mins: 75 },
  { id: 'shave', group: 'Beard', name: 'Shave', detail: 'Hot towel, fresh blade', price: 120, mins: 15 },
  { id: 'beard', group: 'Beard', name: 'Beard trim', detail: 'Shaped and lined', price: 150, mins: 15 },
  { id: 'cleanup', group: 'Skin', name: 'Clean-up', detail: 'Steam, scrub and pack', price: 400, mins: 30 },
  { id: 'facial', group: 'Skin', name: 'Facial', detail: 'Chosen for your skin type', price: 700, mins: 60 },
  { id: 'brow', group: 'Skin', name: 'Eyebrow threading', detail: 'Shape kept natural', price: 50, mins: 15 },
];

export const staff = [
  { id: 'imran', name: 'Imran', role: 'Cuts and shaves', note: 'Short cuts, fades and clean shaves.', does: ['cut', 'kids', 'shave', 'beard'], breaks: [['14:00', '14:45']], off: [] },
  { id: 'rekha', name: 'Rekha', role: 'Skin and long hair', note: 'Long cuts, colour, facials and threading.', does: ['cut', 'long', 'kids', 'colour', 'cleanup', 'facial', 'brow'], breaks: [['13:15', '14:00']], off: [1] },
  { id: 'joy', name: 'Joy', role: 'Cuts and colour', note: 'Textured cuts, beard shaping and colour.', does: ['cut', 'long', 'colour', 'shave', 'beard', 'cleanup'], breaks: [['14:45', '15:30']], off: [4] },
];
