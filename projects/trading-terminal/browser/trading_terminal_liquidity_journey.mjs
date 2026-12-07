import { walkStudies } from './trading_terminal_study_walk.mjs';
const labs = [
  {
    slug: 'finance',
    id: 'C-0182',
    expect: '₹9,740.00',
    witness: 'Lowest balance',
    row: '2 Sun',
    key: 'weekday',
    value: '0',
    select: true,
  },
  {
    slug: 'stock-market',
    id: 'V-0025',
    expect: '₹1,332.29',
    witness: 'Half of volume',
    row: '11:37',
    chart: [
      ['Home', /^10:49/],
      ['End', /^12:18/],
    ],
    key: 'length',
    value: '35',
  },
  {
    slug: 'trading-terminal',
    id: 'B-0001',
    expect: 'Both touched',
    witness: 'First exit',
    row: '09:17',
    key: 'take',
    value: '24',
  },
  {
    slug: 'free-demo-account',
    id: 'U-0113',
    expect: '-1.02%',
    witness: 'External cash flow',
    row: '10:54',
    key: 'flow',
    value: '-12500',
  },
];
await walkStudies('liquidity', labs);
