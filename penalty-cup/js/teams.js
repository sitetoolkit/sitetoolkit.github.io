// =====================================================
// teams.js  -  THE 16 TEAMS
// You can change names and colours here. Keep 16 teams.
//   name     full name on the screen
//   short    3 letters for the scoreboard
//   shirt    main shirt colour        trim  second colour
//   pattern  'plain', 'stripes', 'half', 'sash' or 'hoops'
//   rating   1 (weak) to 5 (strong). Used only for matches
//            that the computer plays against itself.
// =====================================================

export const TEAMS = [
  { id: 'bhu', name: 'Bhutan',      short: 'BHU', shirt: '#f7a600', trim: '#d3340f', shorts: '#d3340f', socks: '#f7a600', pattern: 'half',    rating: 3 },
  { id: 'ind', name: 'India',       short: 'IND', shirt: '#1f6fd6', trim: '#ff9a3c', shorts: '#1f6fd6', socks: '#1f6fd6', pattern: 'plain',   rating: 3 },
  { id: 'nep', name: 'Nepal',       short: 'NEP', shirt: '#c4122f', trim: '#1b3f94', shorts: '#1b3f94', socks: '#c4122f', pattern: 'plain',   rating: 2 },
  { id: 'ban', name: 'Bangladesh',  short: 'BAN', shirt: '#0a6b4b', trim: '#e2333f', shorts: '#ffffff', socks: '#0a6b4b', pattern: 'sash',    rating: 2 },
  { id: 'jpn', name: 'Japan',       short: 'JPN', shirt: '#14308c', trim: '#ffffff', shorts: '#14308c', socks: '#14308c', pattern: 'hoops',   rating: 4 },
  { id: 'kor', name: 'South Korea', short: 'KOR', shirt: '#e23a4a', trim: '#1a1a1a', shorts: '#1a1a1a', socks: '#e23a4a', pattern: 'plain',   rating: 3 },
  { id: 'bra', name: 'Brazil',      short: 'BRA', shirt: '#ffd42a', trim: '#0f8a4b', shorts: '#2450b8', socks: '#ffffff', pattern: 'plain',   rating: 5 },
  { id: 'arg', name: 'Argentina',   short: 'ARG', shirt: '#ffffff', trim: '#74b6e8', shorts: '#1c1c28', socks: '#ffffff', pattern: 'stripes', rating: 5 },
  { id: 'fra', name: 'France',      short: 'FRA', shirt: '#22356f', trim: '#e5383b', shorts: '#ffffff', socks: '#e5383b', pattern: 'plain',   rating: 5 },
  { id: 'ger', name: 'Germany',     short: 'GER', shirt: '#f5f5f5', trim: '#1a1a1a', shorts: '#1a1a1a', socks: '#f5f5f5', pattern: 'sash',    rating: 5 },
  { id: 'esp', name: 'Spain',       short: 'ESP', shirt: '#c8102e', trim: '#ffc72c', shorts: '#1d2f6f', socks: '#1d2f6f', pattern: 'plain',   rating: 5 },
  { id: 'eng', name: 'England',     short: 'ENG', shirt: '#fafafa', trim: '#1b2a57', shorts: '#1b2a57', socks: '#fafafa', pattern: 'plain',   rating: 4 },
  { id: 'por', name: 'Portugal',    short: 'POR', shirt: '#a3152a', trim: '#0d6b3c', shorts: '#0d6b3c', socks: '#a3152a', pattern: 'half',    rating: 4 },
  { id: 'mar', name: 'Morocco',     short: 'MAR', shirt: '#b81d2c', trim: '#0f7a4a', shorts: '#0f7a4a', socks: '#b81d2c', pattern: 'hoops',   rating: 4 },
  { id: 'nga', name: 'Nigeria',     short: 'NGA', shirt: '#12864a', trim: '#eaf7ee', shorts: '#eaf7ee', socks: '#12864a', pattern: 'stripes', rating: 3 },
  { id: 'mex', name: 'Mexico',      short: 'MEX', shirt: '#0b6b45', trim: '#d8262f', shorts: '#ffffff', socks: '#d8262f', pattern: 'plain',   rating: 3 },
];

export const teamById = (id) => TEAMS.find((t) => t.id === id);

// Shirt numbers of the penalty takers, in order
export const KICKER_NUMBERS = [10, 9, 7, 11, 8, 6, 4, 5, 3, 2];
