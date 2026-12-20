/*
  Ridgeform: all business content lives here.
  To rebrand for a new gym: edit this file, src/styles/tokens.css, and replace the photos in src/assets/images
  (keep the same file names, or update the imports below).
*/
import heroImg from '../assets/images/hero.jpg';
import space1 from '../assets/images/space-floor.jpg';
import space2 from '../assets/images/space-racks.jpg';
import space3 from '../assets/images/space-dumbbells.jpg';
import space4 from '../assets/images/space-kettlebells.jpg';
import trainer1 from '../assets/images/trainer-1.jpg';
import trainer2 from '../assets/images/trainer-2.jpg';
import trainer3 from '../assets/images/trainer-3.jpg';
import ogImg from '../assets/images/og.jpg';

export const site = {
  name: 'Ridgeform',
  tagline: 'A calm, well-run strength gym',
  description:
    'Ridgeform is a strength and conditioning gym with coached batches, proper equipment and a plan for beginners. Book a free visit.',
  // Shown in the footer. Keep it true for samples; delete for a real client.
  sampleNotice: 'Sample website. Ridgeform is a fictional gym.',

  // Contact. Placeholder values, replace for a real gym.
  phone: '+91 00000 00000',
  phoneHref: 'tel:+910000000000',
  whatsapp: '910000000000', // country code + number, digits only, for wa.me links
  whatsappGreeting: 'Hi Ridgeform, I have a question about joining.',
  email: 'hello@ridgeform.example',

  address: {
    lines: ['No. 00, Sample Road', 'Example Nagar, Bengaluru 560000'],
    short: 'Example Nagar, Bengaluru',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Example+Nagar+Bengaluru',
    landmark: 'Example Nagar Metro Station',
    // Labels on the simple drawn map in the Visit section
    mapLandmarkLabel: 'Metro, Exit B',
    mapRoadLabel: 'Sample Road',
  },

  // Step-by-step directions from the landmark
  directions: [
    'Take Exit B from Example Nagar Metro Station and turn left onto Sample Road.',
    'Walk about 300 m, past the bank on the corner and the bus stop.',
    'Turn right after the pharmacy. Ridgeform is the grey building on your left, first floor.',
    'Two-wheeler parking is in front. Car parking is in the basement, entry from the side lane.',
  ],

  timezone: 'Asia/Kolkata',
  // Opening hours per weekday (0 = Sunday). Times are 24-hour "HH:MM" in India time.
  hours: {
    0: [['07:00', '11:00']],
    1: [['05:30', '11:00'], ['16:00', '22:00']],
    2: [['05:30', '11:00'], ['16:00', '22:00']],
    3: [['05:30', '11:00'], ['16:00', '22:00']],
    4: [['05:30', '11:00'], ['16:00', '22:00']],
    5: [['05:30', '11:00'], ['16:00', '22:00']],
    6: [['05:30', '11:00'], ['16:00', '22:00']],
  },
  // How the timings are described in words
  batches: [
    { name: 'Morning batch', days: 'Monday to Saturday', time: '5:30 am – 11:00 am' },
    { name: 'Evening batch', days: 'Monday to Saturday', time: '4:00 pm – 10:00 pm' },
    { name: 'Sunday', days: 'Open gym, no classes', time: '7:00 am – 11:00 am' },
  ],
  holidayNote: 'Closed on Diwali, Holi and 15 August. We post other changes on WhatsApp.',

  nav: [
    { label: 'Training', href: '#training' },
    { label: 'Trainers', href: '#trainers' },
    { label: 'Plans', href: '#plans' },
    { label: 'Visit', href: '#visit' },
  ],

  hero: {
    title: 'Strength training, coached properly.',
    text: 'A quiet, well-equipped floor in Example Nagar, with trainers who write your plan and watch your form, from your first session onwards.',
    image: heroImg,
    imageAlt: 'A dark training floor lined with machines under a strip of cool light',
  },

  space: {
    title: 'The floor',
    text: 'Four squat racks, two lifting platforms, dumbbells up to 50 kg and a turf lane for sled work. Enough room that you rarely wait for equipment.',
    images: [
      { src: space1, alt: 'Training floor with benches and cable machines under blue ceiling lights' },
      { src: space2, alt: 'Squat racks and plate storage beside tall windows' },
      { src: space3, alt: 'A long row of dumbbells on a rack' },
      { src: space4, alt: 'Black kettlebells lined up on a rubber floor' },
    ],
    facts: [
      { value: '4', label: 'squat racks' },
      { value: '2', label: 'lifting platforms' },
      { value: '50 kg', label: 'heaviest dumbbells' },
    ],
  },

  training: {
    title: 'What you can train for',
    text: 'Every membership includes the open floor. Coached batches are part of every plan, so there are no extra charges for classes.',
    items: [
      {
        title: 'Strength',
        text: 'Squat, bench, deadlift and the accessories that support them. Programmes run in 8-week blocks, so you can see your numbers go up.',
        detail: 'Mon, Wed, Fri · 7 am and 7 pm',
      },
      {
        title: 'Conditioning',
        text: 'Rowers, bikes, sleds and kettlebells, in short sessions built to improve stamina without leaving you sore for days.',
        detail: 'Tue, Thu, Sat · 6:30 am and 6:30 pm',
      },
      {
        title: 'Personal training',
        text: 'One coach, one plan, sessions at the time you choose. Good for injuries, sport-specific goals, or if you simply prefer it one to one.',
        detail: 'By appointment · 8 or 12 sessions a month',
      },
      {
        title: 'Beginners',
        text: 'A four-week starter course in small groups. You learn the main lifts with light weights before joining the regular batches.',
        detail: 'New group starts every first Monday',
      },
    ],
  },

  firstDay: {
    title: 'New to the gym?',
    text: 'Day one is slow on purpose. Here is what happens.',
    steps: [
      {
        title: 'Come in and look around',
        text: 'Book a visit on WhatsApp or just walk in during staffed hours. We show you the floor, the changing rooms and the lockers.',
      },
      {
        title: 'A 20-minute check-in',
        text: 'A coach asks about your routine, old injuries and what you want from training, then watches a few simple movements.',
      },
      {
        title: 'Your first session',
        text: 'You train with that coach and leave with a written plan for the first four weeks. No sales pitch at the end.',
      },
    ],
  },

  trainers: {
    title: 'The coaches',
    text: 'Certified, full-time and on the floor during every batch.',
    people: [
      {
        name: 'Arjun Menon',
        role: 'Head coach · Strength',
        bio: 'Nine years of coaching lifters, from nervous first-timers to competitive powerlifters.',
        image: trainer3,
        imageAlt: 'Coach Arjun Menon sitting on a bench in the gym',
      },
      {
        name: 'Sneha Kulkarni',
        role: 'Conditioning and mobility',
        bio: 'Played college hockey for years and now builds stamina for people with desk jobs.',
        image: trainer2,
        imageAlt: 'Coach Sneha Kulkarni with a battle rope over her shoulder',
      },
      {
        name: 'Farhan Qureshi',
        role: 'Beginners and personal training',
        bio: 'Patient with new members and careful with backs, knees and shoulders.',
        image: trainer1,
        imageAlt: 'Coach Farhan Qureshi with his arms folded',
      },
    ],
  },

  plans: {
    title: 'Membership plans',
    text: 'All plans include the open floor, coached batches, lockers and a first-week check-in.',
    note: 'Example prices for this sample website.',
    items: [
      {
        name: 'Monthly',
        price: '₹2,500',
        period: 'per month',
        perMonth: '₹2,500 a month',
        features: ['All batches and open floor', 'Starter assessment', 'No lock-in, renew when you like'],
      },
      {
        name: 'Quarterly',
        price: '₹6,600',
        period: 'for 3 months',
        perMonth: '₹2,200 a month',
        badge: 'Popular',
        features: ['All batches and open floor', 'Starter assessment', 'Pause for up to 2 weeks'],
      },
      {
        name: 'Yearly',
        price: '₹21,000',
        period: 'for 12 months',
        perMonth: '₹1,750 a month',
        features: ['All batches and open floor', 'Assessment every quarter', 'Pause for up to 6 weeks'],
      },
    ],
    ptNote: 'Personal training is added on top of any plan, from ₹6,000 for 8 sessions.',
  },

  faqs: [
    {
      q: 'Can I try the gym before I join?',
      a: 'Yes. Your first visit includes a tour and one session with a coach, free of charge. Book it on WhatsApp so a coach is free when you arrive.',
    },
    {
      q: 'I have never lifted weights. Is this the right place?',
      a: 'Yes. Most of our members started here. Join the four-week beginners course, or ask for the starter plan if the timings do not suit you.',
    },
    {
      q: 'Are there women coaches and changing rooms?',
      a: 'Yes. Sneha coaches the morning and evening conditioning batches, and there are separate changing rooms with showers and lockers for men and women.',
    },
    {
      q: 'Can I pause my membership when I travel?',
      a: 'Quarterly plans can be paused for up to two weeks and yearly plans for up to six. Just message us before you leave.',
    },
    {
      q: 'What should I bring on my first day?',
      a: 'Comfortable clothes, clean indoor shoes, a water bottle and a small towel. We provide lockers, but please bring your own lock.',
    },
  ],

  enquiry: {
    title: 'Book a visit',
    text: 'Leave your details and WhatsApp will open with a message ready to send. We usually reply within an hour during opening times.',
    goals: ['Build strength', 'Lose fat', 'Improve fitness for a sport', 'Start from scratch', 'Something else'],
    times: ['Morning batch (5:30 to 11 am)', 'Evening batch (4 to 10 pm)', 'Sunday morning', 'Not sure yet'],
  },

  ogImage: ogImg,
};
