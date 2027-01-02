export const areaKey=value=>value.normalize('NFKC').replace(/[ـً-ْٰ]/gu,'').replace(/[أإآٱ]/gu,'ا').trim().replace(/\s+/gu,' ').toLowerCase()
export const sameArea=(a,b)=>areaKey(a)===areaKey(b)
