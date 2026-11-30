import { checkedSave } from '../petal-diary/petal_diary_model.mjs';
import { event } from '../red-letter-days/red_letter_days_model.mjs';
import { upcoming } from '../red-letter-days/red_letter_days_occurrences.mjs';
import { empty, addAlbum } from '../pocket-album/pocket_album_model.mjs';
import { parcel, inspectParcel } from '../pocket-album/pocket_album_parcel.mjs';
import { pack, unpack } from '../open-when/open_when_post.mjs';
import { moment, paired } from '../date-night/date_night_zones.mjs';

// Synthetic, in-memory examples: no private browser data and no writes to disk.
export function keepsakesDemo() {
  const diary = checkedSave([], {
    date: '2030-06-01',
    flow: 'not logged',
    note: 'Synthetic sample.',
  });
  const [next] = upcoming(
    [event({ id: 'hello', title: 'First hello', date: '2028-06-04', repeat: 'yearly' })],
    '2030-06-01',
  );
  const sample = addAlbum(empty(), 'Demo anniversary', 'demo'),
    album = inspectParcel(parcel(sample, 'demo'));
  const received = unpack(
    pack({ id: 'demo', title: 'Sample letter', body: 'A fictional hello.' }),
    'recipient',
  );
  const time = paired(moment('2030-06-01T20:00', 'UTC'), 'UTC', 'Asia/Kolkata');
  return [
    `Diary: ${diary.length} local check-in`,
    `Anniversary: ${next.days} days away`,
    `Album parcel: ${album.albums[0].name}`,
    `Letter: ${received.title} → ${received.box}`,
    `Same call: ${time.home} UTC / ${time.away} Asia/Kolkata`,
  ];
}
