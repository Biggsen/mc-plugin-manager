/** Experience paid when ExplorationCore first records a structure. */
export const STRUCTURE_DISCOVERY_XP: Record<string, number> = {
  pillager_outpost: 80,
  shipwreck: 80,
  desert_pyramid: 100,
  desert_well: 110,
  ocean_monument: 120,
  buried_treasure: 130,
  jungle_temple: 150,
  ocean_ruin: 80,
  igloo: 180,
  trail_ruins: 200,
  swamp_hut: 130,
  woodland_mansion: 350,
  ancient_city: 500,
  ruined_portal: 80,
}

/** Claim blocks paid with that first structure record. */
export const STRUCTURE_DISCOVERY_CLAIM_BLOCKS: Record<string, number> = {
  pillager_outpost: 10,
  shipwreck: 10,
  desert_pyramid: 12,
  desert_well: 13,
  ocean_monument: 14,
  buried_treasure: 15,
  jungle_temple: 18,
  ocean_ruin: 10,
  igloo: 22,
  trail_ruins: 25,
  swamp_hut: 15,
  woodland_mansion: 35,
  ancient_city: 50,
  ruined_portal: 10,
}
