import type { MilestoneRewardParts } from './milestoneTiers'

export interface ExplorationTemplateEntry {
  message: string
  displayName: string
  reward: MilestoneRewardParts
}

/** Fallback text and rewards for exploration milestones. */
export const EXPLORATION_MILESTONE_TEMPLATES: Record<
  string,
  Record<string, ExplorationTemplateEntry>
> = {
  "villages_discovered": {
    "1": {
      "message": "You discovered a village!",
      "displayName": "Village Wanderer",
      "reward": {
        "execute": [],
        "experience": 50,
        "items": "diamond 1"
      }
    },
    "10": {
      "message": "You discovered 10 villages!",
      "displayName": "Village Scout",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 8",
          "emerald 16",
          "enchanted_book_protection_4 1"
        ]
      }
    },
    "20": {
      "message": "You discovered 20 villages!",
      "displayName": "Village Pathfinder",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 8",
          "emerald 16",
          "enchanted_book_respiration_3 1"
        ]
      }
    },
    "30": {
      "message": "You discovered 30 villages!",
      "displayName": "Village Pioneer",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 10",
          "emerald 20",
          "enchanted_book_blast_protection_4 1"
        ]
      }
    },
    "40": {
      "message": "You discovered 40 villages!",
      "displayName": "Village Wayfarer",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 12",
          "emerald 24",
          "enchanted_book_fire_protection_4 1"
        ]
      }
    },
    "50": {
      "message": "You discovered 50 villages!",
      "displayName": "Village Seeker",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 12",
          "emerald 24",
          "enchanted_book_depth_strider_3 1"
        ]
      }
    },
    "60": {
      "message": "You discovered 60 villages!",
      "displayName": "Village Vanguard",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "iron_ingot 32",
          "diamond 8",
          "emerald 32",
          "enchanted_book_efficiency_5 1"
        ]
      }
    },
    "_all": {
      "message": "You discovered all the villages!",
      "displayName": "Village Legend",
      "reward": {
        "execute": [],
        "experience": 300,
        "items": [
          "diamond 32",
          "emerald 64",
          "yellow_shulker_box 2",
          "ancient_debris 2",
          "enchanted_book_mending_1 1",
          "enchanted_book_efficiency_5 1"
        ]
      }
    },
    "_half": {
      "message": "You discovered half of all the villages!",
      "displayName": "Village Trailblazer",
      "reward": {
        "execute": [],
        "experience": 200,
        "items": [
          "diamond 16",
          "emerald 32",
          "yellow_shulker_box 1",
          "enchanted_book_fortune_3 1"
        ]
      }
    }
  },
  "regions_discovered": {
    "2": {
      "message": "You discovered another region!",
      "displayName": "Region Wanderer",
      "reward": {
        "execute": [],
        "experience": 50,
        "items": "diamond 1"
      }
    },
    "15": {
      "message": "You discovered half of all the regions!",
      "displayName": "Region Trailblazer",
      "reward": {
        "execute": [],
        "experience": 200,
        "items": [
          "netherite_ingot 2",
          "light_gray_shulker_box 1",
          "enchanted_book_mending_1 1"
        ]
      }
    },
    "30": {
      "message": "You discovered all the regions!",
      "displayName": "Region Legend",
      "reward": {
        "execute": [],
        "experience": 300,
        "items": [
          "elytra 1",
          "light_gray_shulker_box 2",
          "netherite_ingot 1",
          "enchanted_book_mending_1 1",
          "enchanted_book_unbreaking_3 1"
        ]
      }
    }
  },
  "hearts_discovered": {
    "1": {
      "message": "You discovered a Heart of a region!",
      "displayName": "Heart Wanderer",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 4",
          "netherite_scrap 1",
          "compass 1"
        ]
      }
    },
    "15": {
      "message": "You discovered half of all the Hearts of regions!",
      "displayName": "Heart Trailblazer",
      "reward": {
        "execute": [],
        "experience": 200,
        "items": [
          "diamond 16",
          "netherite_sword 1",
          "red_shulker_box 1",
          "compass 1"
        ]
      }
    },
    "30": {
      "message": "You discovered all the Hearts of regions!",
      "displayName": "Heart Legend",
      "reward": {
        "execute": [],
        "experience": 500,
        "items": [
          "diamond 64",
          "netherite_chestplate 1",
          "red_shulker_box 2",
          "enchanted_book_mending_1 1"
        ]
      }
    }
  },
  "nerves_discovered": {
    "1": {
      "message": "You discovered a Nerve of a region!",
      "displayName": "Nerve Wanderer",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 4",
          "netherite_scrap 1",
          "compass 1"
        ]
      }
    },
    "15": {
      "message": "You discovered half of all the Nerves of regions!",
      "displayName": "Nerve Trailblazer",
      "reward": {
        "execute": [],
        "experience": 200,
        "items": [
          "diamond 16",
          "netherite_sword 1",
          "red_shulker_box 1",
          "compass 1"
        ]
      }
    },
    "30": {
      "message": "You discovered all the Nerves of regions!",
      "displayName": "Nerve Legend",
      "reward": {
        "execute": [],
        "experience": 500,
        "items": [
          "diamond 64",
          "netherite_chestplate 1",
          "red_shulker_box 2",
          "enchanted_book_mending_1 1"
        ]
      }
    }
  },
  "souls_discovered": {
    "1": {
      "message": "You discovered a Soul of a region!",
      "displayName": "Soul Wanderer",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": [
          "diamond 4",
          "netherite_scrap 1",
          "compass 1"
        ]
      }
    },
    "15": {
      "message": "You discovered half of all the Souls of regions!",
      "displayName": "Soul Trailblazer",
      "reward": {
        "execute": [],
        "experience": 200,
        "items": [
          "diamond 16",
          "netherite_sword 1",
          "red_shulker_box 1",
          "compass 1"
        ]
      }
    },
    "30": {
      "message": "You discovered all the Souls of regions!",
      "displayName": "Soul Legend",
      "reward": {
        "execute": [],
        "experience": 500,
        "items": [
          "diamond 64",
          "netherite_chestplate 1",
          "red_shulker_box 2",
          "enchanted_book_mending_1 1"
        ]
      }
    }
  },
  "nether_regions_discovered": {
    "1": {
      "message": "You discovered a Nether region!",
      "displayName": "Nether Wanderer",
      "reward": {
        "execute": [],
        "experience": 100,
        "items": "netherite_scrap 1"
      }
    },
    "4": {
      "message": "You discovered half of all Nether regions!",
      "displayName": "Nether Trailblazer",
      "reward": {
        "execute": [],
        "experience": 400,
        "items": [
          "crying_obsidian 16",
          "blue_shulker_box 1",
          "enchanted_book_soul_speed_3 1",
          "potion_of_fire_resistance_extended 1"
        ]
      }
    },
    "8": {
      "message": "You discovered all Nether regions!",
      "displayName": "Nether Legend",
      "reward": {
        "execute": [],
        "experience": 800,
        "items": [
          "netherite_ingot 2",
          "ancient_debris 2",
          "black_shulker_box 2",
          "respawn_anchor 1",
          "enchanted_book_mending_1 1",
          "enchanted_book_fire_protection_4 1"
        ]
      }
    }
  },
  "nether_hearts_discovered": {
    "1": {
      "message": "You discovered a Heart of a Nether region!",
      "displayName": "Nether Heart Wanderer",
      "reward": {
        "execute": [],
        "experience": 500,
        "items": [
          "diamond 6",
          "netherite_scrap 2",
          "crying_obsidian 6",
          "potion_of_fire_resistance_1 1"
        ]
      }
    },
    "4": {
      "message": "You discovered half of all Nether Hearts!",
      "displayName": "Nether Heart Trailblazer",
      "reward": {
        "execute": [],
        "experience": 1000,
        "items": [
          "netherite_boots 1",
          "red_shulker_box 1",
          "respawn_anchor 1",
          "enchanted_book_mending_1 1",
          "potion_of_fire_resistance_1 2"
        ]
      }
    },
    "8": {
      "message": "You discovered all Nether Hearts!",
      "displayName": "Nether Heart Legend",
      "reward": {
        "execute": [],
        "experience": 1500,
        "items": [
          "netherite_boots 1",
          "netherite_helmet 1",
          "ancient_debris 4",
          "black_shulker_box 2",
          "enchanted_book_mending_1 1",
          "enchanted_book_unbreaking_3 1",
          "enchanted_book_efficiency_5 1"
        ]
      }
    }
  }
}
