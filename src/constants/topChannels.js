// Curated top YouTube channels by category (2025 trending tech reviewers)
// Note: Channel titles must match YouTube's "channelTitle" exactly as returned by the API.
// Prioritized by relevance, subscriber count, and recent activity
export const TOP_CHANNELS_BY_CATEGORY = {
  smartphones: [
    "Technical Guruji",
    "Geekyranjit", 
    "MKBHD",
    "Mrwhosetheboss",
    "TechBurner"
  ],
  laptops: [
    "MKBHD",
    "Linus Tech Tips",
    "Dave Lee",
    "Jarrod'sTech",
    "TechBurner"
  ],
  earbuds: [
    "MKBHD",
    "TechBurner",
    "Geekyranjit",
    "Technical Guruji",
    "Beebom"
  ],
  headphones: [
    "MKBHD",
    "TechBurner",
    "Rtings.com",
    "SoundGuys",
    "DMS"
  ],
  smartwatch: [
    "MKBHD",
    "TechBurner", 
    "Technical Guruji",
    "Mrwhosetheboss",
    "Geekyranjit"
  ],
  televisions: [
    "MKBHD",
    "TechBurner",
    "Rtings.com",
    "Linus Tech Tips",
    "Technical Guruji"
  ],
  cameras: [
    "MKBHD",
    "Peter McKinnon",
    "Matti Haapoja",
    "DPReview",
    "Gerald Undone"
  ],
  appliances: [
    "Technical Guruji",
    "TechBurner",
    "Beebom",
    "C4ETech",
    "TrakinTech"
  ],
};

export function getCuratedChannels(category) {
  if (!category) return [];
  const key = category.toLowerCase();
  return TOP_CHANNELS_BY_CATEGORY[key] || [];
}
