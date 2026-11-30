export const spaces=[
 {"slug": "mixtape", "name": "Mixtape for Two", "category": "Together", "tone": "pink", "art": "mixtape_cassette.svg", "badge": "Live room", "description": "Pass the headphones. Share a song and meet on the same beat.", "cta": "Open the room"},
 {"slug": "petal-diary", "name": "Petal Diary", "category": "Care", "tone": "sage", "art": "petal_diary_book.svg", "badge": "Device only", "description": "A gentle cycle calendar and a private place to check in.", "cta": "Visit my diary"},
 {"slug": "red-letter-days", "name": "Red-Letter Days", "category": "Keepsakes", "tone": "sand", "art": "red_letter_days_calendar.svg", "badge": "Calendar", "description": "Anniversaries, reunions and all those small firsts worth circling.", "cta": "Circle a date"},
 // NEXT_SPACE
];
export function byCategory(list,category){return category==='All spaces'?list:list.filter(s=>s.category===category);}
