export const deck = [
  {
    id: 'tea',
    name: 'Two mugs, one table',
    minutes: 15,
    energy: 'quiet',
    kit: 'A warm drink each',
    steps: [
      'Make a drink on both ends of the call.',
      'Describe the view from your seat.',
      'Toast one small thing you are grateful for.',
    ],
  },
  {
    id: 'sketch',
    name: 'Portraits without looking',
    minutes: 20,
    energy: 'playful',
    kit: 'Paper and a pen',
    steps: [
      'Face each other on a video call.',
      'Draw for two minutes without looking down.',
      'Reveal both pictures at the same time.',
    ],
  },
  {
    id: 'moon',
    name: 'Under the same moon',
    minutes: 10,
    energy: 'quiet',
    kit: 'A window or a sky photo',
    steps: [
      'Find a comfortable view of your sky.',
      'Describe one color, one sound and one detail.',
      'Write a one-line postcard to each other.',
    ],
  },
  {
    id: 'kitchen',
    name: 'Pantry picnic',
    minutes: 45,
    energy: 'creative',
    kit: 'Snacks you already have',
    steps: [
      'Pick a color or ingredient you both have.',
      'Prepare one small plate on camera.',
      'Name your imaginary café and eat together.',
    ],
  },
  {
    id: 'mix',
    name: 'Three songs for you',
    minutes: 30,
    energy: 'quiet',
    kit: 'Three public music links',
    steps: [
      'Each choose a hello song, a memory song and a goodnight song.',
      'Meet in Mixtape for Two.',
      'Trade the story behind one choice.',
    ],
  },
  {
    id: 'museum',
    name: 'Tiny museum tour',
    minutes: 25,
    energy: 'playful',
    kit: 'Three ordinary objects each',
    steps: [
      'Choose three items in your room.',
      'Invent a museum label for each item.',
      'Give each other a guided tour.',
    ],
  },
  {
    id: 'pages',
    name: 'Read to my window',
    minutes: 20,
    energy: 'quiet',
    kit: 'A short piece you can read aloud',
    steps: [
      'Choose a poem, public-domain passage or your own writing.',
      'Take turns reading a little aloud.',
      'Share a line that stayed with you.',
    ],
  },
  {
    id: 'map',
    name: 'Dream neighborhood',
    minutes: 40,
    energy: 'creative',
    kit: 'Paper and colored pencils',
    steps: [
      'Imagine a place where you both live nearby.',
      'Sketch a café, a park and a cozy home.',
      'Compare your maps and name a shared street.',
    ],
  },
  {
    id: 'hunt',
    name: 'Five-minute color hunt',
    minutes: 15,
    energy: 'playful',
    kit: 'Objects within easy reach',
    steps: [
      'One person picks a color.',
      'Each find three things in that color.',
      'Tell a tiny story using all six.',
    ],
  },
  {
    id: 'future',
    name: 'A postcard from next year',
    minutes: 30,
    energy: 'creative',
    kit: 'A writing surface',
    steps: [
      'Imagine an ordinary good day one year from now.',
      'Write four sentences from that day.',
      'Read them aloud and keep the postcards.',
    ],
  },
];
export function optionsFor({ energy = '', budget = Infinity } = {}) {
  return deck.filter((i) => (!energy || i.energy === energy) && i.minutes <= budget);
}

export function draw(pool, seen = [], random = Math.random) {
  if (!pool.length) return null;
  const eligible = pool.filter((i) => !seen.includes(i.id));
  const cycle = eligible.length
    ? eligible
    : pool.length > 1
      ? pool.filter((i) => i.id !== seen.at(-1))
      : pool;
  const item = cycle[Math.min(cycle.length - 1, Math.floor(random() * cycle.length))];
  return { item, seen: [...(eligible.length ? seen : []), item.id] };
}
