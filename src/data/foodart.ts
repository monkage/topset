/** Small flat drawings of food, 48 by 48. Each shape is [path, colour]. */
const R = '#E5322D', Y = '#FFC400', G = '#0B8A49', L = '#5BB85C', W = '#FFFFFF', K = '#26282D', T = '#E9B872', B = '#8A4B24', P = '#FF9CC2', O = '#FF8A1F', C = '#FFF1CF', S = '#C9CED8', U = '#2E6BFF', D = '#C98A3C';
const o = (x: number, y: number, r: number, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`;
const bowl = (c: string) => [['M5 25h38c0 11-7 17-13 18H18C12 42 5 36 5 25z', c], ['M5 25h38l-.6 4H5.6z', '#00000018']] as [string, string][];
export type Art = [string, string][];
export const FOOD_ART = {
  egg: [['M24 5c10 0 19 10 19 20S35 43 23 43 4 36 5 25 14 5 24 5z', W], ['M24 7.5c9 0 16.5 9 16.5 17.5S34 40.5 23 40.5 6.5 34.5 7.5 25 15 7.5 24 7.5z', C], [o(24, 25, 9), Y], [o(21, 22, 2.6), '#FFE48A']],
  chicken: [['M30 5c9 0 14 7 12 15s-9 13-17 13c-3 0-5 1-7 3l-3-3-3-3c2-2 3-4 3-7C15 13 21 5 30 5z', D], ['M31 9c5 0 8 3 8 7', '#00000000'], ['M15 33l3 3-6 6c0 3-5 3-5 0-3 0-3-5 0-5z', '#E3D3B0'], ['M33 10c4 1 6 4 5 8-1-3-3-5-6-6z', T]],
  steak: [['M12 9c9-6 26-4 31 7 4 9-3 14-10 15-6 1-6 9-14 11C9 44 3 36 5 27c1-7 1-14 7-18z', C], ['M15 13c7-4 20-3 24 5 2 6-2 9-8 10-7 1-7 9-13 10-6 1-9-4-8-10 1-6 0-12 5-15z', R], [o(19, 25, 4.5, 4), C]],
  fish: [['M4 24c6-11 22-14 31-4l8-7c-1 7-1 15 0 22l-8-7C26 38 10 35 4 24z', U], ['M4 24c6 11 22 14 31 4-9 3-22 3-31-4z', '#9DB9FF'], [o(13, 22, 1.8), W], ['M20 17c3 4 3 10 0 14', '#00000000']],
  rice: [['M8 25c0-9 7-15 16-15s16 6 16 15z', W], ['M14 18l3-1M21 14l3 1M28 18l3-1M33 21l2 1M18 22l3 1M26 22l3-1', S], ...bowl(R)],
  curry: [['M7 25c2-6 8-9 17-9s15 3 17 9z', O], [o(17, 22, 3.6), D], [o(27, 20.5, 4), D], [o(34, 23, 2.6), D], ['M22 24c2-2 5-2 6 0z', G], ...bowl(K)],
  beans: [['M7 25c2-6 8-9 17-9s15 3 17 9z', B], [o(16, 21, 3, 2.2), '#B8723C'], [o(24, 19, 3, 2.2), '#B8723C'], [o(32, 21.5, 3, 2.2), '#B8723C'], [o(21, 23.5, 2.6, 2), '#6E3917'], [o(28, 23.5, 2.6, 2), '#6E3917'], ...bowl(Y)],
  oats: [['M7 25c2-6 8-9 17-9s15 3 17 9z', C], [o(18, 21, 2.4), U], [o(24, 19.5, 2.4), R], [o(30, 22, 2.4), U], ...bowl(G)],
  yogurt: [['M11 14h26l-3 27c0 2-2 3-4 3H18c-2 0-4-1-4-3z', P], ['M12.2 24h23.6l-1 9H13.2z', U], ['M9 9h30v6H9z', S]],
  milk: [['M14 17l5-9h12l5 9v26H14z', '#DCE4F5'], ['M14 17l5-9 5 9v26H14z', S], ['M18 3h13v5H18z', R], ['M14 25h22v9H14z', U]],
  cheese: [['M4 27L30 9c8 1 13 8 14 18z', Y], ['M4 27h40v13H4z', '#F0AE00'], [o(16, 34, 3), '#C98600'], [o(30, 32.5, 2.4), '#C98600'], [o(29, 20, 3), '#F0AE00']],
  shake: [['M13 14h22l-3 28c0 1-1 2-3 2H19c-2 0-3-1-3-2z', '#B8723C'], ['M11 9h26v6H11z', K], ['M19 4h10v5H19z', K], ['M14.4 26h19.2l-.9 8H15.3z', W]],
  bread: [['M12 8c8-4 17-4 24 0 6 2 7 10 2 12v19c0 2-1 3-3 3H13c-2 0-3-1-3-3V20c-5-2-4-10 2-12z', D], ['M14 12c6-3 14-3 20 0 4 1 4 6 0 7v19H14V19c-4-1-4-6 0-7z', T]],
  roti: [[o(24, 24, 20), T], [o(24, 24, 17), '#F3CD92'], [o(17, 18, 3, 2.2), D], [o(30, 16, 2.4, 1.8), D], [o(31, 28, 3.4, 2.4), D], [o(19, 31, 2.8, 2), D], [o(24, 23, 1.8), D]],
  pasta: [['M9 25c0-8 6-13 15-13s15 5 15 13z', Y], ['M13 23c2-7 8-9 11-4s8 3 11 3M16 17c4-3 9 0 10 4', '#D99A00'], [o(24, 14.5, 4.5), R], ['M24 10c2-3 5-3 6-1-2 1-4 2-6 1z', G], ...bowl(U)],
  potato: [['M10 12c9-7 26-5 31 7 4 10-5 20-17 21S4 35 5 26c0-6 1-11 5-14z', D], ['M12 16c8-6 21-4 25 5', '#00000000'], [o(18, 20, 1.6), B], [o(30, 18, 1.6), B], [o(26, 30, 1.6), B], [o(15, 30, 1.6), B]],
  fries: [['M13 7h5v20h-5zM20 4h5v22h-5zM27 6h5v20h-5zM33 10h4v16h-4zM9 12h4v14H9z', Y], ['M8 21c5 4 27 4 32 0l-4 21c0 1-1 2-3 2H15c-2 0-3-1-3-2z', R]],
  nuts: [['M14 8c8-3 15 4 15 13S24 37 17 37 5 30 6 21c1-6 3-11 8-13z', B], ['M16 13c-4 6-4 13-1 19', '#00000000'], ['M34 20c5-1 9 3 9 9s-4 12-9 12-9-4-9-9 3-11 9-12z', D]],
  butter: [['M9 15h30l-2 26c0 2-1 3-3 3H14c-2 0-3-1-3-3z', '#B8723C'], ['M7 7h34v9H7z', R], ['M10.4 23h27.2l-.9 11H11.3z', C]],
  banana: [['M36 5l4 2c4 19-9 35-29 34-4 0-5-4-2-5C24 33 33 24 34 9z', Y], ['M36 5l4 2-.4 4-5-1z', B], ['M9 36c13-2 24-10 27-22 0 15-12 25-27 25-2-1-2-2 0-3z', '#E3A900']],
  mango: [['M11 33C3 22 13 6 27 7c12 1 17 11 13 21-4 11-20 17-29 5z', '#FFA51F'], ['M24 8c12-1 19 9 16 20-2 6-7 9-12 11C36 28 33 14 24 8z', '#F0562B'], ['M27 8c1-3 4-5 9-5-1 4-4 6-9 5z', G]],
  apple: [['M24 14c6-5 18-3 18 9 0 11-8 21-13 21-2 0-3-1-5-1s-3 1-5 1C14 44 6 34 6 23 6 11 18 9 24 14z', R], ['M24 13c0-4 1-7 3-9', '#00000000'], ['M25 10c1-6 6-7 10-6-1 5-5 8-10 6z', G], ['M12 20c1-4 4-6 7-6-3 2-5 5-5 10z', '#FF7A72']],
  berry: [[o(15, 28, 9), U], [o(32, 29, 9), U], [o(24, 17, 9), '#5C8BFF'], [o(24, 14, 2.4), K], [o(14, 26, 2.4), K], [o(33, 27, 2.4), K]],
  orange: [[o(24, 26, 18), O], [o(24, 26, 14.5), '#FFB366'], ['M24 26V12M24 26l12-7M24 26l12 7M24 26v14M24 26l-12 7M24 26l-12-7', W], ['M25 8c2-5 7-6 11-4-2 4-6 6-11 4z', G]],
  veg: [['M20 27h8l1 14c0 2-1 3-3 3h-4c-2 0-3-1-3-3z', L], [o(14, 20, 9), G], [o(34, 20, 9), G], [o(24, 13, 10), G], [o(24, 22, 9), G], [o(21, 11, 2.4), L], [o(31, 18, 2.4), L], [o(14, 19, 2.4), L]],
  salad: [['M7 25c0-6 4-9 8-9 1-5 9-7 13-3 6-1 12 4 13 12z', L], [o(17, 22, 3.6), R], [o(31, 21, 3.6), R], ['M22 13c4 2 5 8 2 12h-4c1-4 0-8 2-12z', G], ...bowl(U)],
  carrot: [['M12 18c5-6 14-5 17 1-4 10-11 19-20 25-3 1-5-1-4-4 2-8 4-15 7-22z', O], ['M27 17c0-7 5-12 11-12-1 3-2 5-4 6 4 0 7 1 9 4-5 4-11 5-16 2z', G]],
  oil: [['M17 17h14c4 3 6 7 6 12v12c0 2-1 3-3 3H14c-2 0-3-1-3-3V29c0-5 2-9 6-12z', '#D9C400'], ['M19 4h10v14H19z', G], ['M15 28h18v10H15z', W]],
  burger: [['M6 21C6 11 14 6 24 6s18 5 18 15z', D], ['M5 21h38v4c-5 4-7 0-10 1s-5 3-8 0-6 2-10 0-6 1-10 0z', L], ['M6 27h36v6H6z', B], ['M6 34h36c0 6-3 8-7 8H13c-4 0-7-2-7-8z', T], [o(18, 12, 1.4), C], [o(27, 11, 1.4), C], [o(33, 15, 1.4), C]],
  pizza: [['M4 10c12-7 28-7 40 0l-3 6C31 11 17 11 7 16z', D], ['M8 16c10-5 22-5 32 0L24 45z', Y], [o(19, 21, 3.6), R], [o(30, 22, 3.6), R], [o(24, 32, 3.2), R]],
  wrap: [['M13 12c5-7 17-7 22 0l-4 30c0 2-3 3-7 3s-7-1-7-3z', '#F3CD92'], ['M13 12c5-7 17-7 22 0-5 5-17 5-22 0z', L], [o(20, 11, 2.6), R], [o(28, 11, 2.6), D], ['M15.6 28h16.8L31 42c0 2-3 3-7 3s-7-1-7-3z', S]],
  soup: [['M7 25c2-4 8-6 17-6s15 2 17 6z', R], [o(19, 22.5, 2), G], [o(28, 22, 2), Y], ['M18 13c-3-3 3-4 0-8M27 13c-3-3 3-4 0-8', '#00000000'], ...bowl(S)],
  sweet: [[o(24, 24, 19), D], ['M24 6c11 0 18 8 18 17 0 3-3 2-4 5s-4 2-6 5-5 1-8 3-6-2-9-3-3-4-6-6-3-6-2-9C8 11 15 6 24 6z', P], [o(24, 24, 6), W], ['M15 14l3 2M31 13l-2 3M36 23l-3 1M13 25l3-1M32 32l-2-3M19 34l1-3', U]],
  choc: [['M10 5h28v38H10z', B], ['M13 8h10v9H13zM25 8h10v9H25zM13 19h10v7H13zM25 19h10v7H25z', '#A8622F'], ['M8 28h32v16H8z', R], ['M8 28h32v4H8z', S]],
  drink: [['M11 10h26l-3 32c0 1-1 2-3 2H17c-2 0-3-1-3-2z', '#DCE4F5'], ['M12.3 21h23.4l-2 21c0 1-1 2-3 2H17c-2 0-3-1-3-2z', O], ['M25 21l5-18 4 1-5 17z', R]],
  coffee: [['M7 15h28v18c0 6-4 10-9 10H16c-5 0-9-4-9-10z', R], ['M35 19h4c6 0 6 14-4 14v-4c5 0 5-6 1-6h-1z', R], [o(21, 15.5, 14, 4), S], [o(21, 15.5, 11.5, 2.8), B]],
  dish: [['M8 25c2-8 8-12 16-12s14 4 16 12z', D], ['M14 19c3-2 6 0 8-1s5-3 8-1', C], [o(31, 21, 2.6), G], [o(18, 22.5, 2.4), R], ...bowl(S)],
} satisfies Record<string, Art>;
export type FoodIcon = keyof typeof FOOD_ART;
const RULES: [RegExp, FoodIcon][] = [
  [/egg(?!plant)|omelet/, 'egg'], [/burger|hamburger|sandwich|sub\b/, 'burger'], [/pizza/, 'pizza'], [/wrap|burrito|taco|shawarma|falafel|gyro|fajita/, 'wrap'], [/fries|chips|fried potato|hash brown|crisps/, 'fries'],
  [/soup|broth|stew|chowder/, 'soup'], [/curry|biryani|butter chicken|tikka|masala|korma/, 'curry'], [/peanut butter|almond butter|\bjam\b|jelly|honey|maple|spread/, 'butter'], [/whey|protein (powder|shake|bar)|shake|smoothie/, 'shake'],
  [/yogurt|\bcurd|kefir|labneh|pudding/, 'yogurt'], [/ice cream|cake|donut|doughnut|cookie|muffin|pastry|\bpie\b|sweets\b|candies|candy|frosting|gulab|brownie|waffle|pancake/, 'sweet'], [/chocolate|cocoa|bar\b/, 'choc'],
  [/coffee|tea\b|espresso|latte/, 'coffee'], [/juice|soda|cola|drink|beverage|lemonade|beer|wine|water/, 'drink'], [/milk(?!shake)/, 'milk'], [/cheese|paneer|cheddar|mozzarella|feta/, 'cheese'],
  [/chicken|turkey|duck|poultry|wing/, 'chicken'], [/tuna|salmon|fish|cod|tilapia|sardine|shrimp|crab|trout|sushi|mackerel|herring|halibut/, 'fish'], [/beef|steak|lamb|goat|veal|pork|bacon|sausage|meat|ham\b|bison|kebab|salami|pepperoni/, 'steak'],
  [/lentil|dal\b|daal|bean|chickpea|hummus|peas|soy|tofu|tempeh|edamame/, 'beans'], [/rice|quinoa|couscous|bulgur|barley/, 'rice'], [/oat|cereal|granola|muesli|porridge|cornflake/, 'oats'], [/roti|chapati|naan|tortilla|pita|paratha|flatbread/, 'roti'],
  [/bread|toast|bagel|bun|roll|croissant|cracker|biscuit/, 'bread'], [/pasta|noodle|spaghetti|macaroni|lasagna|ramen/, 'pasta'], [/potato|yam|cassava/, 'potato'], [/almond|nut|cashew|pistachio|pecan|seed/, 'nuts'],
  [/banana|plantain/, 'banana'], [/apple(?!sauce juice)|pear|peach|plum|cherr|nectarine|pomegranate/, 'apple'], [/mango|papaya|apricot|guava/, 'mango'], [/berr|grape|raisin|date|fig/, 'berry'], [/orange|lemon|lime|grapefruit|tangerine|clementine|melon|pineapple|kiwi/, 'orange'],
  [/carrot|beet|radish|turnip|sweet potato|squash|pumpkin/, 'carrot'], [/salad|lettuce|tomato|cucumber|pepper|onion/, 'salad'], [/broccoli|spinach|kale|cabbage|cauliflower|vegetable|asparagus|celery|zucchini|mushroom|corn|okra|sprouts/, 'veg'], [/oil|butter|ghee|margarine|mayonnaise|dressing|sauce/, 'oil'],
];
export const iconFor = (name: string): FoodIcon => { const n = name.toLowerCase(); return RULES.find(([re]) => re.test(n))?.[1] ?? 'dish'; };
