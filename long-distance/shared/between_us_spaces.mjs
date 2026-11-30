export const spaces=[
 {"slug": "mixtape", "name": "Mixtape for Two", "category": "Together", "tone": "pink", "art": "mixtape_cassette.svg", "badge": "Live room", "description": "Pass the headphones. Share a song and meet on the same beat.", "cta": "Open the room"},
 {"slug": "petal-diary", "name": "Petal Diary", "category": "Care", "tone": "sage", "art": "petal_diary_book.svg", "badge": "Device only", "description": "A gentle cycle calendar and a private place to check in.", "cta": "Visit my diary"},
 {"slug": "red-letter-days", "name": "Red-Letter Days", "category": "Keepsakes", "tone": "sand", "art": "red_letter_days_calendar.svg", "badge": "Calendar", "description": "Anniversaries, reunions and all those small firsts worth circling.", "cta": "Circle a date"},
 {"slug": "pocket-album", "name": "Pocket Album", "category": "Keepsakes", "tone": "lilac", "art": "pocket_album_polaroids.svg", "badge": "Photo shelf", "description": "Collect a visit, an anniversary or a tiny ordinary miracle in pictures.", "cta": "Open the album"},
 {"slug": "open-when", "name": "Open When", "category": "Keepsakes", "tone": "blush", "art": "open_when_envelope.svg", "badge": "Letters", "description": "Leave a few words for the moment your person needs them most.", "cta": "Write a letter"},
 {"slug": "date-night", "name": "Date Night Post", "category": "Together", "tone": "blue", "art": "date_night_tea.svg", "badge": "Date planner", "description": "Find a cozy date idea and plan one hello across two time zones.", "cta": "Plan a date"},
 // NEXT_SPACE
];
export function byCategory(list,category){return category==='All spaces'?list:list.filter(s=>s.category===category);}
