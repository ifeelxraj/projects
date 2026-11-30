export const spaces=[
 {"slug": "mixtape", "name": "Mixtape for Two", "category": "Together", "tone": "pink", "art": "mixtape_cassette.svg", "badge": "Live room", "description": "Pass the headphones. Share a song and meet on the same beat.", "cta": "Open the room"},
 // NEXT_SPACE
];
export function byCategory(list,category){return category==='All spaces'?list:list.filter(s=>s.category===category);}
