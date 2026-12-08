/** Live credit packs — 1 credit = 1 LLM turn (ask or grade). */
const PACKS = {
  starter: {
    id: 'starter',
    name: 'Starter — 50 Live turns',
    description: 'Enough for ~5 full Live interviews.',
    credits: 50,
    amountCents: 900,
    badge: 'Start here',
  },
  founder: {
    id: 'founder',
    name: 'Founder — 200 Live turns',
    description: 'Serious prep before partner week.',
    credits: 200,
    amountCents: 2900,
    badge: 'Most popular',
  },
  intense: {
    id: 'intense',
    name: 'Intense — 500 Live turns',
    description: 'Daily drills through interview season.',
    credits: 500,
    amountCents: 6900,
    badge: 'Best value',
  },
};

const FREE_SIGNUP_CREDITS = 5;

module.exports = { PACKS, FREE_SIGNUP_CREDITS };
