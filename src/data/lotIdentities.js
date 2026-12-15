export const LOT_IDENTITIES = {
  phoenix: { id: 'phoenix', name: 'Phoenix', primaryColor: '#F97316', secondaryColor: '#EF4444' },
  dragons: { id: 'dragons', name: 'Dragons', primaryColor: '#EF4444', secondaryColor: '#B91C1C' },
  pegasus: { id: 'pegasus', name: 'Pegasus', primaryColor: '#38BDF8', secondaryColor: '#6366F1' },
  thunderbird: { id: 'thunderbird', name: 'Thunderbird', primaryColor: '#F59E0B', secondaryColor: '#3B82F6' },
  unicorns: { id: 'unicorns', name: 'Unicorns', primaryColor: '#EC4899', secondaryColor: '#8B5CF6' },
  titans: { id: 'titans', name: 'Titans', primaryColor: '#FB923C', secondaryColor: '#9A3412' },
  guardians: { id: 'guardians', name: 'Guardians', primaryColor: '#10B981', secondaryColor: '#047857' },
  warriors: { id: 'warriors', name: 'Warriors', primaryColor: '#E11D48', secondaryColor: '#F97316' },
  sentinels: { id: 'sentinels', name: 'Sentinels', primaryColor: '#6366F1', secondaryColor: '#3B82F6' },
  avengers: { id: 'avengers', name: 'Avengers', primaryColor: '#3B82F6', secondaryColor: '#EF4444' },
  hurricanes: { id: 'hurricanes', name: 'Hurricanes', primaryColor: '#06B6D4', secondaryColor: '#0284C7' },
  glaciers: { id: 'glaciers', name: 'Glaciers', primaryColor: '#67E8F9', secondaryColor: '#0EA5E9' },
  blaze: { id: 'blaze', name: 'Blaze', primaryColor: '#FB923C', secondaryColor: '#DC2626' },
  falcons: { id: 'falcons', name: 'Falcons', primaryColor: '#F59E0B', secondaryColor: '#D97706' },
  panthers: { id: 'panthers', name: 'Panthers', primaryColor: '#A855F7', secondaryColor: '#6D28D9' },
  griffins: { id: 'griffins', name: 'Griffins', primaryColor: '#FBBF24', secondaryColor: '#B45309' },
  'frost-wolves': { id: 'frost-wolves', name: 'Frost Wolves', primaryColor: '#38BDF8', secondaryColor: '#1D4ED8' },
  hydras: { id: 'hydras', name: 'Hydras', primaryColor: '#14B8A6', secondaryColor: '#0F766E' },
  cyclops: { id: 'cyclops', name: 'Cyclops', primaryColor: '#F43F5E', secondaryColor: '#9F1239' },
  celestials: { id: 'celestials', name: 'Celestials', primaryColor: '#C084FC', secondaryColor: '#F59E0B' },
  stormbreakers: { id: 'stormbreakers', name: 'Stormbreakers', primaryColor: '#38BDF8', secondaryColor: '#818CF8' },
  vipers: { id: 'vipers', name: 'Vipers', primaryColor: '#22C55E', secondaryColor: '#15803D' },
  beyonders: { id: 'beyonders', name: 'Beyonders', primaryColor: '#8B5CF6', secondaryColor: '#06B6D4' },
  meteors: { id: 'meteors', name: 'Meteors', primaryColor: '#FB923C', secondaryColor: '#EA580C' },
  terminators: { id: 'terminators', name: 'Terminators', primaryColor: '#F87171', secondaryColor: '#991B1B' },
  asgardians: { id: 'asgardians', name: 'Asgardians', primaryColor: '#FBBF24', secondaryColor: '#38BDF8' },
  lightbringers: { id: 'lightbringers', name: 'Lightbringers', primaryColor: '#FDBA74', secondaryColor: '#F97316' },
  immortals: { id: 'immortals', name: 'Immortals', primaryColor: '#F59E0B', secondaryColor: '#7C3AED' },
  scorpions: { id: 'scorpions', name: 'Scorpions', primaryColor: '#F97316', secondaryColor: '#DC2626' },
  defenders: { id: 'defenders', name: 'Defenders', primaryColor: '#38BDF8', secondaryColor: '#10B981' },
};

export function getLotIdentity(rawLot) {
  const normalized = String(rawLot || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');

  if (LOT_IDENTITIES[normalized]) {
    return LOT_IDENTITIES[normalized];
  }

  return {
    id: normalized || 'defenders',
    name: rawLot ? String(rawLot).trim() : 'Team Crest',
    primaryColor: '#F97316',
    secondaryColor: '#FB923C',
  };
}

export function resolveTeamLot(team) {
  if (!team) return '';
  return team.lot || team.lotId || team.lotName || team.teamName || '';
}
