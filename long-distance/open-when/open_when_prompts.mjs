export const prompts = {
  'you miss me': [
    'If I could sit beside you right now, I would…',
    'A tiny thing that makes me feel close to you is…',
  ],
  'you need a smile': [
    'The story I always want to retell with you is…',
    'If I could send a hug through the post, it would come with…',
  ],
  'we celebrate': [
    'I noticed how much heart you put into…',
    'When we look back on today, I hope we remember…',
  ],
  'it is a quiet night': [
    'Outside my window tonight…',
    'Imagine our two lamps glowing at the same time…',
  ],
  'just because': [
    'I wanted to write down one thing I appreciate about you…',
    'The ordinary moment I am looking forward to is…',
  ],
};
export function promptFor(occasion, turn = 0) {
  const list = prompts[occasion];
  if (!Array.isArray(list)) throw new Error('Unknown occasion.');
  return list[Math.abs(Math.trunc(turn)) % list.length];
}
