// After the authored milestones, every additional interval earns tokens.
// Keep the first steps in order so existing quest indexes and talent gates survive.
export const QUEST_CHAINS = [
  {
    id: 'chain-wave',
    icon: 'map',
    steps: [
      {
        name: 'Reach Wave 10',
        condition: { type: 'wave', target: 10 },
        reward: { type: 'tokens', value: 1 },
      },
      {
        name: 'Reach Wave 25',
        condition: { type: 'wave', target: 25 },
        reward: { type: 'tokens', value: 1 },
      },
      {
        name: 'Reach Wave 50',
        condition: { type: 'wave', target: 50 },
        reward: { type: 'statPoint', value: 1 },
      },
      {
        name: 'Reach Wave 100',
        condition: { type: 'wave', target: 100 },
        reward: { type: 'essence', value: 1 },
      },
    ],
    infiniteScaling: {
      seed: 100,
      interval: 25,
      nameTemplate: (t) => `Reach Wave ${t}`,
      tokens: 4,
    },
  },
  {
    id: 'chain-forges',
    icon: 'forge',
    steps: [
      {
        name: 'Forge 5 Items',
        condition: { type: 'forges', target: 5 },
        reward: { type: 'tokens', value: 1 },
      },
      {
        name: 'Forge 15 Items',
        condition: { type: 'forges', target: 15 },
        reward: { type: 'tokens', value: 1 },
      },
      {
        name: 'Forge 30 Items',
        condition: { type: 'forges', target: 30 },
        reward: { type: 'statPoint', value: 1 },
      },
    ],
    infiniteScaling: {
      seed: 30,
      interval: 50,
      nameTemplate: (t) => `Forge ${t} Items`,
      tokens: 4,
    },
  },
  {
    id: 'chain-kills',
    icon: 'leftHand',
    steps: [
      {
        name: 'Kill 30 Enemies',
        condition: { type: 'kills', target: 30 },
        reward: { type: 'tokens', value: 1 },
      },
      {
        name: 'Kill 75 Enemies',
        condition: { type: 'kills', target: 75 },
        reward: { type: 'tokens', value: 1 },
      },
      {
        name: 'Kill 150 Enemies',
        condition: { type: 'kills', target: 150 },
        reward: { type: 'statPoint', value: 1 },
      },
    ],
    infiniteScaling: {
      seed: 150,
      interval: 100,
      nameTemplate: (t) => `Kill ${t} Enemies`,
      tokens: 4,
    },
  },
  {
    id: 'chain-ascend',
    icon: 'anvil',
    steps: [
      {
        name: 'Reach forge level 10',
        condition: { type: 'ascensions', target: 10 },
        reward: { type: 'tokens', value: 2 },
      },
      {
        name: 'Reach forge level 20',
        condition: { type: 'ascensions', target: 20 },
        reward: { type: 'tokens', value: 3 },
      },
      {
        name: 'Reach forge level 35',
        condition: { type: 'ascensions', target: 35 },
        reward: { type: 'essence', value: 1 },
      },
    ],
    infiniteScaling: {
      seed: 35,
      interval: 5,
      nameTemplate: (t) => `Reach forge level ${t}`,
      tokens: 4,
    },
  },
]
