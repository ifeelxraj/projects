export const spaces=[
 // NEXT_SPACE
];
export function byCategory(list,category){return category==='All spaces'?list:list.filter(s=>s.category===category);}
