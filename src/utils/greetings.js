// Witty, nostalgic, and thoughtful random alumni welcome messages (Platinum & Gold)

export const PLATINUM_GREETINGS = [
  "From last-row whispers to boardroom decisions — welcome back, Platinum Legend!",
  "No 9:00 AM attendance proxy needed today. The red carpet is yours!",
  "Years passed, degrees aged like fine wine, and the canteen samosas still miss you.",
  "You survived internal vivas and group projects — now come claim your Platinum spotlight!",
  "The campus grew, the memories stayed golden, and your Platinum seat is waiting.",
  "Once a student sprinting past the NH-9 gate, today an honored Platinum Alum. Welcome home!"
];

export const GOLD_GREETINGS = [
  "Same campus, fresher chai, better stories — welcome back to IMS!",
  "Warning: Visiting campus may cause sudden nostalgia and unstoppable batchmate selfies.",
  "Time flies when you're conquering the world — glad you made a pit stop back home!",
  "No assignments, no surprise quizzes — just good music, great lunch, and old friends.",
  "Your batchmates are already asking if you've changed. Come prove you're still the life of the squad!",
  "From lecture halls to life milestones — thank you for carrying the IMS spirit forward."
];

export function getRandomGreeting(category = 'Gold', seed = '') {
  const pool = String(category).toLowerCase() === 'platinum' ? PLATINUM_GREETINGS : GOLD_GREETINGS;
  if (!seed) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}
