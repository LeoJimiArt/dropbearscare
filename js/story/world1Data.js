/**
 * DROP BEAR SCARE 2.0 - Story Mode World 1 Data: THE EUCALYPTUS VALLEY
 *
 * Playable Levels:
 *  - `1-1: GUMTREE TRAIL` (Extended 4960px forest adventure with Top-Canopy Drop Bears,
 *    decoy rustling bushes, Hollow Log Slide Tunnels, Coiling Spiny Echidnas, Outback
 *    Checkpoint, and a SEAMLESS in-level Canopy Ambush Clearing!)
 *  - `1-2: KOOKABURRA CANOPY` (Brand-new high-altitude sunlit treetop stage with
 *    custom `bg_canopy.png` sky vista, Eucalyptus Tree-Crown islands, Springy Gum-Leaf
 *    Trampolines, Rising Thermal Updrafts, Vertical Canopy Lifts & Winged Drop Bears!)
 *  - `B1: VEGEMITE VAULT` (25s bonus treasure dash!)
 */
(function (global) {
  'use strict';

  const WORLD_1 = {
    id: 'world_1',
    name: 'WORLD 1: EUCALYPTUS VALLEY',
    subtitle: 'RESCUE THE GOLDEN VEGEMITE JAR FROM KING DROP BEAR!',

    paths: [
      { from: '1-1', to: '1-2', secret: false },
      { from: '1-2', to: 'B1', secret: false, bonus: true },
      { from: '1-2', to: '1-3', secret: false },
      { from: '1-3', to: '1-S', secret: true },
      { from: '1-3', to: '1-4', secret: false },
      { from: '1-4', to: '1-5', secret: false },
      { from: '1-5', to: '1-6', secret: false },
      { from: '1-6', to: '1-★', secret: true },
      { from: '1-6', to: '1-7', secret: false },
      { from: '1-7', to: '1-8', secret: false }
    ],

    nodes: [
      {
        id: '1-1',
        code: '1-1',
        name: 'GUMTREE TRAIL',
        type: 'standard',
        stageId: 'daylight',
        biomeLabel: 'BUSH MEADOW',
        segmentTag: 'CLASSIC AMBUSH',
        playable: true,
        x: 96,
        y: 332,
        neighbors: { up: '1-2', right: '1-3' },
        summary: 'Forest trail with Classic Drop-Bear Ambush & towering canopy vine!'
      },
      {
        id: '1-2',
        code: '1-2',
        name: 'KOOKABURRA CANOPY',
        type: 'standard',
        stageId: 'daylight',
        biomeLabel: 'HIGH TREETOPS',
        segmentTag: 'HAMMOCK PARAGLIDE',
        playable: true,
        unlockAfter: '1-1',
        x: 144,
        y: 236,
        neighbors: { down: '1-1', up: 'B1', left: 'B1', right: '1-3' },
        summary: 'Ride sky updrafts & parachute down in a hammock evading bears!'
      },
      {
        id: 'B1',
        code: 'B1',
        name: 'VEGEMITE VAULT',
        type: 'bonus',
        stageId: 'daylight',
        biomeLabel: 'BONUS GROVE',
        segmentTag: '25s RUSH',
        playable: true,
        unlockAfter: '1-2',
        x: 96,
        y: 148,
        neighbors: { down: '1-2', right: '1-2' },
        summary: '25s treasure dash! Zero pits, springs & 3 Gum Stars.'
      },
      {
        id: '1-3',
        code: '1-3',
        name: 'RED-DIRT GORGE',
        type: 'standard',
        stageId: 'dusk',
        biomeLabel: 'OCHRE CANYON',
        segmentTag: 'BARRELS • ZIPLINE',
        playable: true,
        unlockAfter: '1-2',
        x: 224,
        y: 410,
        neighbors: { left: '1-1', up: '1-2', right: '1-4', down: '1-S' },
        summary: 'Blast through Barrel Cannons, ride Zip-Lines, dodge Boulders & meet 2 chill campfire bears!'
      },
      {
        id: '1-S',
        code: '1-✦',
        lockedCode: '?',
        name: 'ORBITAL DRIFT',
        lockedName: 'SECRET SIGNAL',
        type: 'secret',
        stageId: 'night',
        biomeLabel: 'OUTER SPACE',
        lockedBiomeLabel: '???',
        segmentTag: 'ZERO-G FLOAT',
        lockedSegmentTag: 'HINT IN 1-3',
        playable: true,
        requiresUnlock: true,
        x: 158,
        y: 466,
        neighbors: { up: '1-3', right: '1-3' },
        summary: 'Zero-G space float high above Australia! Drift past asteroids & Astronaut Drop Bears!',
        lockedSummary: 'A strange cosmic signal pulses high above Red-Dirt Gorge during the boulder run...'
      },
      {
        id: '1-4',
        code: '1-4',
        name: 'BILLABONG CROSSING',
        type: 'standard',
        stageId: 'dusk',
        biomeLabel: 'TURQUOISE CREEK',
        segmentTag: 'OVERDRIVE BARGE',
        playable: true,
        unlockAfter: '1-3',
        x: 256,
        y: 304,
        neighbors: { down: '1-3', left: '1-2', right: '1-5', up: '1-6' },
        summary: 'Hop sinking lily pads & snapping crocs, greet a friendly platypus & defend the Overdrive River Barge!'
      },
      {
        id: '1-5',
        code: '1-5',
        name: 'WARNING SIGN RIDGE',
        type: 'standard',
        stageId: 'dusk',
        biomeLabel: 'OUTBACK RIDGE',
        segmentTag: 'ALPHA ARENA',
        playable: true,
        unlockAfter: '1-4',
        x: 350,
        y: 332,
        neighbors: { left: '1-4', up: '1-6', right: '1-7' },
        summary: 'Fling off spring-loaded Warning Signs & battle the Twin Alpha Drop Bears atop the ridge fortress!'
      },
      {
        id: '1-6',
        code: '1-6',
        name: 'BRAMBLE HOLLOW',
        type: 'standard',
        stageId: 'night',
        biomeLabel: 'MOONLIT HOLLOW',
        segmentTag: 'VINES • SNAKES',
        playable: true,
        unlockAfter: '1-5',
        x: 320,
        y: 212,
        neighbors: { down: '1-5', left: '1-4', up: '1-★', right: '1-7' },
        summary: 'Swing across moonlit vines, outwit Red-Bellied Black Snakes & uncover the hidden Gum-Leaf Switch!'
      },
      {
        id: '1-★',
        code: '1-★',
        name: 'STARLIGHT STAMPEDE',
        type: 'secret',
        stageId: 'night',
        biomeLabel: 'STARLIT NIGHT SKY',
        segmentTag: 'EAGLE FLIGHT',
        playable: true,
        unlockAfter: '1-6',
        x: 344,
        y: 128,
        neighbors: { down: '1-6', right: '1-7' },
        summary: 'Burst above the canopy on a Giant Golden Eagle! Zoom through moon rays & rainbow coin constellations!'
      },
      {
        id: '1-7',
        code: '1-7',
        name: 'RAINBOW CAMPFIRE',
        type: 'standard',
        stageId: 'dusk',
        biomeLabel: 'TWILIGHT CAMP',
        segmentTag: 'N64 3D TRIP',
        playable: true,
        unlockAfter: '1-6',
        x: 452,
        y: 288,
        neighbors: { left: '1-6', down: '1-5', up: '1-8', right: '1-8' },
        summary: 'Find a crazy glowing rainbow shroom, sit by the fire with Billy & Paddy & enter a wild N64 3D trip!'
      },
      {
        id: '1-8',
        code: '1-8',
        name: "KING DROP BEAR'S GUM",
        type: 'boss',
        stageId: 'bloodmoon',
        biomeLabel: 'GHOST GUM',
        segmentTag: 'FINAL BOSS',
        playable: true,
        unlockAfter: '1-7',
        x: 494,
        y: 178,
        neighbors: { down: '1-7', left: '1-7' },
        summary: 'Battle King Drop Bear across 3 epic phases & reclaim the Golden Vegemite Jar!'
      }
    ],

    levels: {
      /* =====================================================================
       * LEVEL 1-1: GUMTREE TRAIL (Extended 4960px + Seamless In-Level Ambush!)
       * =================================================================== */
      '1-1': {
        id: '1-1',
        nextLevelId: '1-2',
        name: '1-1 GUMTREE TRAIL',
        stageId: 'daylight',
        bgKey: 'bgDay',
        hasTopCanopy: true,
        worldWidth: 5640,
        secretCameraCapX: 4200, // Keeps the Secret Koala Grove 100% hidden off-screen past the Giant Vine!
        secretRevealX: 4885,    // Walk past the Giant Tree Trunk to the edge of the screen to unveil it!
        groundY: 690,
        spawn: { x: 110, y: 690 },
        checkpointX: 2045,
        goalX: 4680,
        goalViaVine: true, // Climb the Giant Vine all the way above the top canopy into Level 2!

        // 4 Solid Australian bush terrain chunks with scenic misty ravines (chunk 4 extends secretly past the vine!)
        solids: [
          { x: 0, y: 690, w: 920, h: 240 },
          { x: 1055, y: 690, w: 1865, h: 240 },
          { x: 3250, y: 690, w: 860, h: 240 },
          { x: 4380, y: 690, w: 1260, h: 240 }
        ],

        platforms: [
          // Zone 1: Teaching step
          { x: 265, y: 580, w: 175, h: 20 },
          // Zone 2: High Canopy Route above Hollow Log Tunnel #1
          { x: 1095, y: 472, w: 170, h: 20 },
          { x: 1320, y: 386, w: 185, h: 20 },
          { x: 1575, y: 450, w: 175, h: 20 },
          // Zone 4: Tiered canopy climb above Hollow Log #2 & Echidna
          { x: 3340, y: 572, w: 175, h: 20 },
          { x: 3585, y: 476, w: 170, h: 20 },
          { x: 3825, y: 398, w: 150, h: 20 },
          // Zone 5: Giant Tree Ascent perch beside the towering canopy vine
          { x: 4465, y: 480, w: 115, h: 20 }
        ],

        // Climbable Giant Eucalyptus Vine rising ALL THE WAY above the top canopy into Level 2!
        climbVines: [
          { x: 4655, topY: -30, bottomY: 690, showTrunk: true, isGoalVine: true, label: 'CLIMB TO CANOPY ▲' }
        ],

        // Clean opening trail — no random dash walls or reset rings in 1-1!
        dashGates: [],
        dashRings: [],

        // Hollow Log Slide Tunnels (56px clearance -> SLIDE through or run over top!)
        tunnels: [
          { x: 1470, y: 540, w: 245, h: 94, label: 'SLIDE!' },
          { x: 3560, y: 540, w: 215, h: 94, label: 'SLIDE!' }
        ],

        movingPlatforms: [
          { x: 938, y: 612, w: 115, h: 20, minX: 926, maxX: 965, speed: 64, axis: 'x' },
          { x: 2965, y: 604, w: 135, h: 20, minX: 2940, maxX: 3115, speed: 88, axis: 'x' }
        ],

        crumblePlatforms: [
          { x: 4145, y: 612, w: 102, h: 20 },
          { x: 4265, y: 552, w: 100, h: 20 }
        ],

        crates: [
          { x: 330, y: 454, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 1160, y: 558, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 1640, y: 322, w: 44, h: 44, reward: 'shield' },
          { x: 3405, y: 446, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 3878, y: 272, w: 44, h: 44, reward: 'shield' },
          // Hidden Secret Koala Grove Bonus Coin Crates!
          { x: 5165, y: 545, w: 44, h: 44, reward: 'coins', count: 8 },
          { x: 5255, y: 545, w: 44, h: 44, reward: 'coins', count: 8 }
        ],

        springs: [
          { x: 825, y: 654, w: 54, h: 36 },
          { x: 2855, y: 654, w: 54, h: 36 },
          { x: 4465, y: 654, w: 54, h: 36 },
          { x: 5055, y: 654, w: 54, h: 36 } // Secret Grove spring to bounce through upper coin arches!
        ],

        // Friendly Dancing Koala (NOT a Drop Bear!) vibing inside the Hidden Coin Grove past the vine!
        dancingKoalas: [
          { x: 5465, y: 690 }
        ],

        leafBounces: [],
        updrafts: [],

        // Dynamic Coiling & Leaping Spiny Echidnas
        echidnas: [
          { x: 1245, minX: 1090, maxX: 1445, speed: 94, leapHeight: 132 },
          { x: 3895, minX: 3790, maxX: 4085, speed: 108, leapHeight: 136 }
        ],

        // Decoy / Distraction Canopy Bushes along the top of the screen (rustle with NO bear!)
        decoyBushes: [
          { x: 280, rustleTrigger: true },
          { x: 490, rustleTrigger: false },
          { x: 885, rustleTrigger: true },
          { x: 1185, rustleTrigger: true },
          { x: 1525, rustleTrigger: false },
          { x: 1945, rustleTrigger: true },
          { x: 2290, rustleTrigger: false },
          { x: 2630, rustleTrigger: false },
          { x: 3090, rustleTrigger: true },
          { x: 3410, rustleTrigger: true },
          { x: 3970, rustleTrigger: true },
          { x: 4320, rustleTrigger: false },
          { x: 4640, rustleTrigger: true }
        ],

        // Drop Bears — including Top-of-Screen Canopy Droppers (y: 82) + Patrollers + Winged Gliders!
        enemies: [
          { kind: 'patrol', x: 540, y: 690, minX: 410, maxX: 745, speed: 78 },
          { kind: 'dropper', x: 695, y: 82, triggerDist: 230, minX: 495, maxX: 845, speed: 84 },
          { kind: 'patrol', x: 1405, y: 386, minX: 1335, maxX: 1490, speed: 62 },
          { kind: 'dropper', x: 1805, y: 82, triggerDist: 240, minX: 1720, maxX: 1965, speed: 88 },
          { kind: 'glider', x: 3090, baseY: 468, minX: 2950, maxX: 3230, speed: 94 },
          { kind: 'patrol', x: 3455, y: 690, minX: 3280, maxX: 3545, speed: 86 },
          { kind: 'dropper', x: 3675, y: 82, triggerDist: 245, minX: 3560, maxX: 3820, speed: 88 },
          { kind: 'glider', x: 4240, baseY: 444, minX: 4120, maxX: 4375, speed: 88 },
          { kind: 'dropper', x: 4590, y: 82, triggerDist: 245, minX: 4480, maxX: 4720, speed: 92 }
        ],

        // Seamless In-Level Classic Drop-Bear Ambush Clearing (smooth camera zoom + Classic bears on level grass!)
        ambushZones: [
          {
            id: '1-1-classic-ambush',
            startX: 2195,
            endX: 2775,
            targetCount: 8,
            classicStyle: true,
            title: 'CLASSIC DROP AMBUSH!',
            subtitle: 'DODGE OR KO 8 DROP BEARS!'
          }
        ],

        segments: [],

        // 3 Collectible Gum Stars
        stars: [
          { id: 0, x: 1412, y: 296 },  // High Canopy Route
          { id: 1, x: 3090, y: 340 },  // Super-Stomp off the Winged Glider over the Misty Gorge!
          { id: 2, x: 4655, y: 240 }   // High up the Giant Eucalyptus Vine Climb above the canopy!
        ],

        coins: [
          // Zone 1
          { x: 295, y: 536 }, { x: 350, y: 536 }, { x: 405, y: 536 },
          { x: 525, y: 615 }, { x: 575, y: 600 }, { x: 625, y: 615 },
          // Zone 2 High Canopy + Slide Tunnel #1
          { x: 1135, y: 428 }, { x: 1185, y: 428 }, { x: 1235, y: 428 },
          { x: 1610, y: 406 }, { x: 1660, y: 406 }, { x: 1710, y: 406 },
          { x: 1500, y: 664 }, { x: 1545, y: 664 }, { x: 1590, y: 664 }, { x: 1635, y: 664 }, { x: 1680, y: 664 },
          // Zone 4 Gorge + Slide Tunnel #2
          { x: 3010, y: 556 }, { x: 3065, y: 556 },
          { x: 3380, y: 528 }, { x: 3435, y: 528 }, { x: 3490, y: 528 },
          { x: 3590, y: 664 }, { x: 3635, y: 664 }, { x: 3680, y: 664 }, { x: 3725, y: 664 },
          { x: 3625, y: 432 }, { x: 3680, y: 432 },
          // Zone 5 Crumble Leap + Towering Vine Climb trail all the way to the sky!
          { x: 4195, y: 562 }, { x: 4315, y: 504 },
          { x: 4655, y: 560 }, { x: 4655, y: 485 }, { x: 4655, y: 410 }, { x: 4655, y: 335 }, { x: 4655, y: 155 },
          // HIDDEN SECRET KOALA GROVE TREASURE TROVE (42 sparkling Gum Coins past the Giant Vine!)
          // Ground treasure carpet
          { x: 4965, y: 650 }, { x: 5005, y: 650 }, { x: 5130, y: 650 }, { x: 5170, y: 650 },
          { x: 5210, y: 650 }, { x: 5250, y: 650 }, { x: 5290, y: 650 }, { x: 5330, y: 650 },
          { x: 5370, y: 650 }, { x: 5545, y: 650 }, { x: 5585, y: 650 },
          // Mid celebratory wave
          { x: 4985, y: 580 }, { x: 5025, y: 555 }, { x: 5110, y: 510 }, { x: 5150, y: 485 },
          { x: 5190, y: 470 }, { x: 5230, y: 470 }, { x: 5270, y: 485 }, { x: 5310, y: 510 },
          { x: 5350, y: 545 }, { x: 5540, y: 575 }, { x: 5580, y: 575 },
          // High rainbow coin shower reachable via the Secret Grove spring!
          { x: 5065, y: 430 }, { x: 5110, y: 385 }, { x: 5155, y: 350 }, { x: 5205, y: 330 },
          { x: 5255, y: 325 }, { x: 5305, y: 330 }, { x: 5355, y: 350 }, { x: 5400, y: 385 },
          { x: 5445, y: 430 }, { x: 5495, y: 430 }, { x: 5540, y: 465 },
          // Glittering halo above the friendly Dancing Koala!
          { x: 5415, y: 510 }, { x: 5465, y: 485 }, { x: 5515, y: 510 },
          { x: 5205, y: 400 }, { x: 5255, y: 390 }, { x: 5305, y: 400 },
          { x: 5155, y: 425 }, { x: 5355, y: 425 }, { x: 5565, y: 515 }
        ],

        shields: [
          { x: 3898, y: 352 }
        ]
      },

      /* =====================================================================
       * LEVEL 1-2: KOOKABURRA CANOPY (Open Blue Sky, Bushy Treetops, Silk Webs & Updrafts!)
       * =================================================================== */
      '1-2': {
        id: '1-2',
        nextLevelId: '1-3',
        name: '1-2 KOOKABURRA CANOPY',
        stageId: 'daylight',
        bgKey: 'storyBgCanopy',
        isTreetop: true,
        hasTopCanopy: false, // You're ON TOP of the canopy — open whimsical blue sky overhead!
        vineArrivalIntro: { x: 76, startY: 880, targetY: 640 }, // Climbs up vine & pops onto the canopy!
        worldWidth: 6080,
        groundY: 690,
        spawn: { x: 120, y: 640 },
        checkpointX: 2150,
        summitCheckpointX: 5275,
        goalX: 5900,
        goalViaHammock: true, // Leap into the Outback Hammock at the Summit Pier to paraglide down!
        hammockLaunch: { x: 5765, y: 580, pierStartX: 5620, pierW: 250 },

        // 6 Bushy Sunlit Tree-Crown Islands extending all the way to the bottom of the canvas!
        solids: [
          { x: 0, y: 640, w: 690, h: 320 },
          { x: 960, y: 590, w: 610, h: 360 },
          { x: 1960, y: 630, w: 540, h: 320 },
          { x: 2890, y: 600, w: 640, h: 360 },
          { x: 4120, y: 610, w: 720, h: 360 },
          { x: 5220, y: 580, w: 500, h: 380 } // Kookaburra Summit Launch Island!
        ],

        // Arrival vine emerging up from Level 1's forest floor right at spawn!
        climbVines: [
          { x: 76, topY: 628, bottomY: 940, showTrunk: false, label: '' }
        ],

        platforms: [
          { x: 270, y: 520, w: 170, h: 20 },
          { x: 745, y: 460, w: 150, h: 20 },
          { x: 1140, y: 445, w: 185, h: 20 },
          { x: 1620, y: 415, w: 155, h: 20 },
          { x: 2495, y: 430, w: 175, h: 20 },
          { x: 3060, y: 465, w: 180, h: 20 },
          { x: 3630, y: 420, w: 165, h: 20 },
          { x: 4240, y: 470, w: 175, h: 20 },
          { x: 4510, y: 385, w: 170, h: 20 },
          { x: 4935, y: 425, w: 155, h: 20 },
          // Wooden Summit Lookout Pier jutting out over the valley sky!
          { x: 5620, y: 580, w: 250, h: 22 }
        ],

        // Curated Canopy Dash Reset directly beneath Gum Star #1!
        dashGates: [],
        dashRings: [
          { x: 820, y: 370, dir: 1, boostVx: 560, boostVy: -245 }
        ],

        tunnels: [],

        // Vertical Bobbing Canopy Lifts (`axis: 'y'`) + Horizontal Branch Rafts!
        movingPlatforms: [
          { x: 1790, y: 520, w: 120, h: 20, minY: 360, maxY: 590, speed: 95, axis: 'y' },
          { x: 2700, y: 510, w: 130, h: 20, minY: 350, maxY: 595, speed: 108, axis: 'y' },
          { x: 3885, y: 515, w: 130, h: 20, minX: 3840, maxX: 4005, speed: 90, axis: 'x' },
          { x: 5060, y: 505, w: 125, h: 20, minY: 360, maxY: 575, speed: 102, axis: 'y' }
        ],

        crumblePlatforms: [
          { x: 1440, y: 340, w: 105, h: 20 },
          { x: 3440, y: 495, w: 105, h: 20 },
          { x: 3795, y: 355, w: 105, h: 20 },
          { x: 4725, y: 465, w: 105, h: 20 }
        ],

        crates: [
          { x: 332, y: 392, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 1210, y: 318, w: 44, h: 44, reward: 'shield' },
          { x: 2560, y: 305, w: 44, h: 44, reward: 'coins', count: 6 },
          { x: 3125, y: 338, w: 44, h: 44, reward: 'shield' },
          { x: 4570, y: 260, w: 44, h: 44, reward: 'coins', count: 6 },
          { x: 5395, y: 442, w: 44, h: 44, reward: 'shield' } // Fresh Shield right before the Hammock Launch!
        ],

        springs: [],
        leafBounces: [],

        // Whimsical Australian Golden Orb-Weaver Silk Bounce Webs!
        bounceWebs: [
          { x: 530, y: 594, w: 104, h: 48 },
          { x: 1005, y: 544, w: 104, h: 48 },
          { x: 2325, y: 584, w: 104, h: 48 },
          { x: 3345, y: 554, w: 104, h: 48 },
          { x: 4165, y: 564, w: 104, h: 48 },
          { x: 4700, y: 564, w: 104, h: 48 }
        ],

        // 4 Rising Outback Thermal Wind Updrafts between treetops!
        updrafts: [
          { x: 710, y: 170, w: 225, h: 720, strength: 1.0 },
          { x: 1595, y: 150, w: 205, h: 740, strength: 1.08 },
          { x: 3560, y: 150, w: 270, h: 740, strength: 1.12 },
          { x: 4865, y: 160, w: 230, h: 730, strength: 1.12 }
        ],

        echidnas: [
          { x: 1275, minX: 1125, maxX: 1525, speed: 96, leapHeight: 130 },
          { x: 4460, minX: 4305, maxX: 4685, speed: 102, leapHeight: 134 }
        ],

        decoyBushes: [],

        // Winged Drop Bear Sky Patrols + Treetop Prowlers across all 6 zones!
        enemies: [
          { kind: 'glider', x: 815, baseY: 365, minX: 695, maxX: 955, speed: 88 },
          { kind: 'patrol', x: 1225, y: 590, minX: 1080, maxX: 1470, speed: 80 },
          { kind: 'glider', x: 1455, baseY: 295, minX: 1310, maxX: 1575, speed: 90 },
          { kind: 'glider', x: 1715, baseY: 315, minX: 1585, maxX: 1875, speed: 96 },
          { kind: 'patrol', x: 2265, y: 630, minX: 2040, maxX: 2440, speed: 84 },
          { kind: 'glider', x: 2675, baseY: 335, minX: 2515, maxX: 2875, speed: 98 },
          { kind: 'patrol', x: 3150, y: 600, minX: 2945, maxX: 3330, speed: 86 },
          { kind: 'glider', x: 3710, baseY: 325, minX: 3545, maxX: 3895, speed: 102 },
          { kind: 'patrol', x: 4325, y: 610, minX: 4180, maxX: 4465, speed: 88 },
          { kind: 'glider', x: 4995, baseY: 310, minX: 4845, maxX: 5185, speed: 104 },
          { kind: 'patrol', x: 5495, y: 580, minX: 5365, maxX: 5600, speed: 90 }
        ],

        ambushZones: [],
        segments: [],

        // Stars #1 & #2 high in the treetops — and Star #3 waits mid-air inside the Hammock Paraglide!
        stars: [
          { id: 0, x: 820, y: 245 },   // Ride Thermal Updraft #1 skyward!
          { id: 1, x: 3710, y: 215 }   // Float on Updraft #3 above the Winged Drop Bear!
        ],

        coins: [
          // Zone 1
          { x: 300, y: 476 }, { x: 355, y: 476 }, { x: 410, y: 476 },
          { x: 590, y: 470 }, { x: 645, y: 405 }, { x: 710, y: 355 },
          { x: 820, y: 325 }, { x: 820, y: 385 },
          // Zone 2
          { x: 1175, y: 400 }, { x: 1230, y: 400 }, { x: 1285, y: 400 },
          { x: 1655, y: 370 }, { x: 1715, y: 370 },
          // Zone 3
          { x: 1850, y: 430 }, { x: 1850, y: 375 },
          { x: 2530, y: 385 }, { x: 2585, y: 385 }, { x: 2640, y: 385 },
          // Zone 4
          { x: 3100, y: 420 }, { x: 3155, y: 420 }, { x: 3210, y: 420 },
          { x: 3665, y: 370 }, { x: 3720, y: 370 }, { x: 3775, y: 370 },
          // Zone 5 Extended Web & Updraft Slalom
          { x: 4280, y: 422 }, { x: 4335, y: 422 }, { x: 4390, y: 422 },
          { x: 4555, y: 340 }, { x: 4615, y: 340 },
          { x: 4975, y: 380 }, { x: 5035, y: 380 },
          // Zone 6 Summit Lookout approach
          { x: 5420, y: 535 }, { x: 5480, y: 535 }, { x: 5540, y: 535 }
        ],

        shields: [
          { x: 2765, y: 395 }
        ]
      },

      /* =====================================================================
       * LEVEL 1-3: RED-DIRT GORGE (Extended 7-Zone 7600px Outback Canyon Adventure!)
       * Features: Rolling Canyon Boulders, Geothermal Steam Geysers, 2 Chill Campfire
       *           Koalas Moral Choice, DKC-Style Outback Launch Barrels, High Canyon
       *           Zip-Lines, Embedded Red-Dirt Bush Run Stampede & 2 Checkpoints!
       * =================================================================== */
      '1-3': {
        id: '1-3',
        nextLevelId: '1-4',
        name: '1-3 RED-DIRT GORGE',
        musicTrack: 'gorge',
        stageId: 'dusk',
        bgKey: 'storyBgGorge',
        isGorge: true,
        allowVerticalCam: true,
        secretSpaceMinCamY: -2280,
        secretSpacePortal: { x: 8752, y: -2040, targetLevelId: '1-S' },
        hasTopCanopy: false,
        entryTransition: { type: 'hammock_drop' },
        exitTransition: { type: 'creek_dive', label: 'TO BILLABONG ▼' },
        worldWidth: 12280,
        groundY: 690,
        spawn: { x: 110, y: 670 },
        checkpointX: 2420,
        summitCheckpointX: 6820,
        goalX: 12120,

        // Sculpted Terracotta Sandstone Canyon Mesas — Stepped Terraces, COLOSSAL Super-Cannon Chasms & Stampede!
        solids: [
          // Zone 1: Wide Safe Opening Clearing -> Boulder Catch-Chasm (440..540) -> 3-Tier Stepped Boulder Canyon!
          { x: 0, y: 670, w: 440, h: 280 },        // 1a: Safe Opening Clearing (1 clean Patrol Bear + watch boulders plunge!)
          { x: 540, y: 670, w: 260, h: 280 },      // 1b: Lower Boulder Terrace (uncluttered boulder hop!)
          { x: 800, y: 615, w: 250, h: 335 },      // 1c: Mid Boulder Terrace (boulders bounce cleanly down!)
          { x: 1050, y: 560, w: 260, h: 390 },     // 1d: High Boulder Chute Summit!
          { x: 1420, y: 650, w: 1140, h: 300 },    // Zone 2: Open Stomp Runway, Chill Campfire Cove & Checkpoint #1
          // (Zone 3: x 2560..5320 is the COLOSSAL 2,760px Grand Canyon Double Super-Cannon Abyss!!)
          { x: 5320, y: 650, w: 310, h: 300 },     // Zone 4a: Clean Barrel #2 Landing & Lower Boulder Ridge
          { x: 5630, y: 600, w: 270, h: 350 },     // Zone 4b: Upper Boulder Ridge & Zip-Line Launch
          // (Zone 4c: x 5900..6710 is the High Zip-Line & Crumbling Bridge Gorge!)
          // Zone 5: Deep Canyon Checkpoint #2 & CLEAN-PACED IN-LEVEL BUSH RUN STAMPEDE (x 6710..9280)!
          { x: 6710, y: 660, w: 1065, h: 290 },    // 5a: Checkpoint #2, Slide Arch #1, open Bear runway -> Ravine #1!
          { x: 7910, y: 660, w: 710, h: 290 },     // 5b: Open Echidna beat, Slide Arch #2 -> Ravine Spring #2!
          { x: 8780, y: 660, w: 500, h: 290 },     // 5c: Clean final Bear beat -> SAFE EXIT! Arch (Boulder Smash!)
          // Zone 6: 2-Tier Stepped Fast Boulder Gauntlet (clean spacing, zero air geysers!)
          { x: 9420, y: 640, w: 360, h: 310 },     // 6a: Lower Boulder Mesa (boulders plunge off x=9420!)
          { x: 9780, y: 585, w: 380, h: 365 },     // 6b: Upper Boulder Chute Mesa -> Sunset Super-Cannon!
          // (Zone 7a: x 10160..11850 is the COLOSSAL 1,690px Sunset Finale Super-Cannon Abyss!!)
          { x: 11850, y: 620, w: 430, h: 330 }     // Zone 7b: Sunset Overlook Campfire Goal!
        ],

        platforms: [
          // Zone 1 spacious sandstone perches above bouncing boulders (clean 150px+ headroom!)
          { x: 590, y: 520, w: 165, h: 20 },
          { x: 855, y: 460, w: 165, h: 20 },
          // Zone 2 upper sandstone overlook (reached cleanly via Spring OR stomping the Magpie!)
          { x: 1755, y: 475, w: 180, h: 20 },
          // Zone 4 Zip-Line approach shelf (clean step up from S6)
          { x: 5710, y: 460, w: 145, h: 20 },
          // Zone 4b landing mesa after Zip-Line #1
          { x: 6315, y: 580, w: 145, h: 20 },
          // Zone 6 spacious upper sandstone escape perches (165px+ clearance!)
          { x: 9615, y: 470, w: 160, h: 20 },
          { x: 9910, y: 415, w: 160, h: 20 },

          // ==================== SECRET SKY-TO-SPACE GAUNTLET (During Zone 5 Boulder Run!) ====================
          // Tier 1: Canyon Rim Entry -> Crumble Crag -> Sandstone Wall-Jump Chimney!
          { x: 8735, y: 440, w: 145, h: 20, spaceTier: 'canyon' },   // Entry perch (off Ravine Spring or double-jump)
          { x: 8745, y: 185, w: 118, h: 20, spaceTier: 'canyon' },   // Launch ledge into Wall-Jump Chimney #1
          // Tier 2: Sunset Clouds (Moving Shuttle, Crumbling Clouds, Dash Ring Chasm, Cloud Bear, Vertical Lift!)
          { x: 8915, y: -225, w: 130, h: 22, spaceTier: 'cloud' },   // Chimney #1 summit exit perch
          { x: 8925, y: -625, w: 125, h: 22, spaceTier: 'cloud' },   // Post-Dash-Ring Eastern Cloud Perch
          // Tier 3: Upper Stratosphere (Spring Rocket -> Starry Orbital Wall-Jump Chimney!)
          { x: 8755, y: -1055, w: 130, h: 22, spaceTier: 'strato' }, // Stratosphere breather ledge
          { x: 8792, y: -1175, w: 120, h: 22, spaceTier: 'strato' }, // High-Altitude Spring Launchpad (centered under Chimney #2!)
          // Tier 4: Outer Space Orbit (Orbital Shuttle -> Crumbling Asteroid -> Space Dash Ring -> Portal!)
          { x: 8575, y: -1685, w: 122, h: 24, spaceTier: 'space' },  // Chimney #2 Orbital exit ledge
          { x: 8640, y: -1965, w: 225, h: 26, spaceTier: 'space' }   // Final Space Summit -> SPACE WARP PORTAL!
        ],

        // Purposeful Integrated Wall-Jump Chimneys built directly into the Secret Sky-to-Space Gauntlet!
        wallPillars: [
          // Chimney #1: Red-Sandstone Sky Shaft (y = 170 -> -195, 168px inner wall-kick gap!)
          { x: 8660, y: -195, w: 42, h: 365, style: 'sandstone', chimneyMidX: 8785 },
          { x: 8870, y: -195, w: 42, h: 365, style: 'sandstone' },
          // Chimney #2: Starry Stratosphere Orbital Shaft (y = -1340 -> -1665, 168px inner gap!)
          { x: 8725, y: -1665, w: 42, h: 325, style: 'hollow', chimneyMidX: 8850 },
          { x: 8935, y: -1665, w: 42, h: 325, style: 'hollow' }
        ],

        // Curated Sandstone Shield Vault Wall + Secret Space-Climb Cloud Dash Reset!
        dashGates: [
          { x: 6910, y: 550, w: 38, h: 110, style: 'sandstone', rewardCoins: 12 }
        ],
        dashRings: [
          // Secret Sky-to-Space Cloud Chasm Dash Reset on the hidden climb to Orbital Drift!
          { x: 8765, y: -585, dir: 1, boostVx: 520, boostVy: -355 }
        ],

        // Purposeful Red-Sandstone Canyon Slide-Arches with generous sightlines before & after!
        tunnels: [
          { x: 7250, y: 510, w: 215, h: 94, label: 'SLIDE!' },
          { x: 8315, y: 510, w: 205, h: 94, label: 'SLIDE!' }
        ],

        movingPlatforms: [
          { x: 9295, y: 555, w: 115, h: 20, minY: 460, maxY: 620, speed: 100, axis: 'y' },
          // Secret Sky-to-Space Shuttles & Cloud Elevator!
          { x: 8720, y: -355, w: 120, h: 20, minX: 8620, maxX: 8870, speed: 125, axis: 'x' },
          { x: 8585, y: -900, w: 115, h: 20, minY: -1025, maxY: -835, speed: 112, axis: 'y' },
          { x: 8755, y: -1790, w: 112, h: 20, minX: 8675, maxX: 8955, speed: 138, axis: 'x' }
        ],

        crumblePlatforms: [
          { x: 6480, y: 565, w: 100, h: 20 },
          { x: 6595, y: 515, w: 100, h: 20 },
          { x: 9470, y: 525, w: 100, h: 20 },
          // Secret Sky-to-Space Crumbling Canyon, Cloud & Asteroid Crags!
          { x: 8945, y: 310, w: 115, h: 20 },
          { x: 8580, y: -485, w: 112, h: 20 },
          { x: 8750, y: -760, w: 108, h: 20 },
          { x: 8965, y: -1890, w: 105, h: 20 }
        ],

        crates: [
          { x: 195, y: 538, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 1485, y: 518, w: 44, h: 44, reward: 'coins', count: 6 },
          { x: 5485, y: 515, w: 44, h: 44, reward: 'shield' },
          { x: 9670, y: 342, w: 44, h: 44, reward: 'coins', count: 6 },
          { x: 9968, y: 288, w: 44, h: 44, reward: 'shield' }
        ],

        springs: [
          { x: 1945, y: 614, w: 54, h: 36 }, // Optional easy spring up to Star #1 ledge (or stomp Magpie!)
          { x: 2495, y: 614, w: 54, h: 36 }, // Spring straight into Grand Canyon Super-Cannon #1!
          { x: 6380, y: 544, w: 54, h: 36 }, // Spring across Crumbling Gorge!
          { x: 8555, y: 624, w: 54, h: 36 }, // Stampede Ravine Spring Vault over swooping Magpie!
          { x: 9525, y: 604, w: 54, h: 36 }, // Zone 6 open-sky Spring onto upper boulder escape ledge!
          { x: 8826, y: -1211, w: 50, h: 36 } // High-Altitude Stratosphere Spring (shoots straight up Chimney #2 shaft!)
        ],

        leafBounces: [],
        bounceWebs: [],
        updrafts: [],
        geysers: [], // Zero floaty air columns in Red-Dirt Gorge — pure grounded canyon flow!

        // GIANT SWINGING IRON-BANDED CANYON WRECKING-PENDULUMS (Time your colossal cannon blast as they swing clear!)
        canyonGates: [
          // Zone 3 Pendulum #1: Swings across Barrel #1's colossal 1,347px cross-canyon super-blast!
          { pivotX: 3260, pivotY: 26, length: 325, maxAngle: 0.72, speed: 1.85, phase: 0.4, radius: 40, style: 'canyon' },
          // Zone 3 Pendulum #2: Swings across Moving Barrel #2's colossal 1,468px cliff-rocket into Zone 4!
          { pivotX: 4540, pivotY: 22, length: 265, maxAngle: 0.74, speed: 1.95, phase: 2.3, radius: 40, style: 'canyon' },
          // Zone 7 Sunset Pendulum #3: Swings across the epic 1,825px Sunset Finale Super-Cannon!
          { pivotX: 10820, pivotY: 26, length: 285, maxAngle: 0.72, speed: 1.9, phase: 1.1, radius: 42, style: 'canyon' }
        ],

        // COLOSSAL LONG-RANGE SUPER-CANNON BARRELS (Rockets you 1,340–1,825px across huge canyon abysses!!)
        launchBarrels: [
          // Zone 3 Grand Canyon Super-Cannon Chain: 1,347px rocket -> Moving Catch-Barrel #2 -> 1,468px canyon rocket!
          { x: 2655, y: 515, angle: 1.15, power: 1140, flightTime: 1.65, bobAmp: 4 },
          { x: 4002, y: 415, angle: 1.14, power: 960, flightTime: 1.65, moveAmpY: 28, moveSpeed: 1.35, movePhase: 0.4 },
          // Zone 7 Sunset Finale Super-Cannon: ONE jaw-dropping 1,825px rocket straight to the Sunset Goal Mesa!
          { x: 10215, y: 485, angle: 1.14, power: 1140, flightTime: 1.85, bobAmp: 4 }
        ],

        // HIGH CANYON STEEL ZIP-LINE (Zone 4 Gorge!)
        zipLines: [
          { x1: 5825, y1: 385, x2: 6360, y2: 505, speed: 465 }
        ],

        // ROLLING TERRACOTTA CANYON BOULDER CHUTES (Clean 3.6-3.8s rhythm, bounces down steps -> plunges off cliffs!)
        boulderSpawners: [
          { x: 1255, y: 560, dir: -1, speed: 235, interval: 3.8, minX: 400, maxX: 1320, size: 66, initialDelay: 0.25 },
          { x: 5865, y: 600, dir: -1, speed: 245, interval: 3.8, minX: 5220, maxX: 5910, size: 68, initialDelay: 0.8 },
          { x: 10110, y: 585, dir: -1, speed: 260, interval: 3.6, minX: 9320, maxX: 10170, size: 70, initialDelay: 0.7 }
        ],

        // THE 2 CHILL CAMPFIRE DROP BEAR KOALAS (Zone 2 Cove — cozy uncluttered campsite!)
        // Walk past peacefully for +10 Coins & Shield, OR Stomp / Slide-KO them!
        chillCamps: [
          {
            x: 2135,
            y: 650,
            bears: [
              { dx: -74, spriteKey: 'runBearChill1', name: 'MALLOW' },
              { dx: 74, spriteKey: 'runBearChill2', name: 'BILLY' }
            ]
          }
        ],

        // Wide, uncluttered Echidna clearings (plenty of room to duck under leap & BELLY BONK!)
        echidnas: [
          { x: 8095, minX: 7980, maxX: 8235, speed: 94, leapHeight: 135 } // Open Zone 5b Stampede Echidna!
        ],

        decoyBushes: [],

        // Thoughtfully Spaced, Stomp-Friendly Enemies (every ground & air enemy is cleanly stomp-able!)
        enemies: [
          // Zone 1a: Clean warm-up Patrol Bear on open sunlit floor (wide sky above, zero boulders!)
          { kind: 'patrol', x: 315, y: 670, minX: 245, maxX: 405, speed: 70 },
          // Zone 2: Classic Stomp-Chain Showcase! Stomp Patrol Bear -> bounce straight onto low Magpie -> Star #1!
          { kind: 'patrol', x: 1655, y: 650, minX: 1555, maxX: 1815, speed: 78 },
          { kind: 'glider', x: 1740, baseY: 515, minX: 1585, maxX: 1875, speed: 92 },
          // Zone 3: Swooping Magpie hovering right in Barrel #1's 1,347px super-flight corridor (BARREL SMASH! +5!)
          { kind: 'glider', x: 3655, baseY: 340, minX: 3540, maxX: 3775, speed: 96 },
          // Zone 4: Swooping Magpie cruising cleanly beneath Zip-Line #1 (jump off mid-zip to stomp!)
          { kind: 'glider', x: 6120, baseY: 500, minX: 5960, maxX: 6280, speed: 98 },
          // Zone 5 Stampede: Clean separated beats (Slide Arch #1 -> 120px runway -> Bear -> 135px takeoff -> Ravine!)
          { kind: 'patrol', x: 7615, y: 660, minX: 7575, maxX: 7705, speed: 72 },
          { kind: 'glider', x: 8700, baseY: 535, minX: 8635, maxX: 8775, speed: 92 },
          { kind: 'patrol', x: 8975, y: 660, minX: 8885, maxX: 9090, speed: 76 },
          // Zone 6: Clean single-jump stomp height Magpie (125px above S11) over the upper terrace!
          { kind: 'glider', x: 9850, baseY: 460, minX: 9705, maxX: 10005, speed: 96 },
          // Zone 7: Sunset Magpie right in the 1,825px Sunset Super-Cannon's blazing blast arc!
          { kind: 'glider', x: 11385, baseY: 345, minX: 11260, maxX: 11520, speed: 95 },
          // Secret Sky-to-Space High-Altitude Patrolling Drop Bears (stomp or Air-Dash KO!)
          { kind: 'glider', x: 8765, baseY: -690, minX: 8640, maxX: 8960, speed: 105 },
          { kind: 'glider', x: 8830, baseY: -1725, minX: 8660, maxX: 9010, speed: 112 }
        ],

        ambushZones: [],

        // SEAMLESS IN-LEVEL RED-DIRT BUSH RUN STAMPEDE (Zero screen cut — Giant Chasing Boulder!)
        stampedeZones: [
          {
            id: '1-3-bushrun-stampede',
            startX: 7060,
            endX: 9180,
            speed: 355,
            floorY: 660
          }
        ],

        segments: [],

        // 3 High-Skill Collectible Gum Stars!
        stars: [
          { id: 0, x: 1845, y: 365 },   // Star #1: Stomp-chain off the Zone 2 Magpie (or Spring!) above the overlook!
          { id: 1, x: 4825, y: 300 },   // Star #2: Time Moving Barrel #2 past Wrecking-Pendulum #2!
          { id: 2, x: 11210, y: 300 }   // Star #3: Time the 1,825px Sunset Finale Super-Cannon past Pendulum #3!
        ],

        coins: [
          // Zone 1 Stepped Terraced Boulder Canyon coin arcs!
          { x: 470, y: 595 }, { x: 505, y: 580 },
          { x: 635, y: 478 }, { x: 695, y: 478 },
          { x: 900, y: 418 }, { x: 960, y: 418 },
          { x: 1350, y: 495 }, { x: 1390, y: 525 },
          // Zone 2 Stomp-Chain & Upper Overlook arc
          { x: 1795, y: 432 }, { x: 1845, y: 432 }, { x: 1895, y: 432 },
          // Zone 3 COLOSSAL Grand Canyon Super-Cannon coin streams!
          { x: 2945, y: 395 }, { x: 3085, y: 360 }, { x: 3465, y: 328 }, { x: 3655, y: 340 }, { x: 3825, y: 365 },
          { x: 4250, y: 325 }, { x: 4410, y: 285 }, { x: 4710, y: 292 }, { x: 4985, y: 340 }, { x: 5185, y: 430 },
          // Zone 4 Zip-Line golden coin line!
          { x: 5920, y: 445 }, { x: 6000, y: 462 }, { x: 6080, y: 480 },
          { x: 6160, y: 498 }, { x: 6240, y: 515 },
          // Zone 5 Seamless Bush Run Stampede Sprint Trails (spaced cleanly through arches & over ravines!)
          { x: 7130, y: 625 }, { x: 7185, y: 625 },
          { x: 7285, y: 634 }, { x: 7335, y: 634 }, { x: 7385, y: 634 }, { x: 7435, y: 634 },
          { x: 7805, y: 565 }, { x: 7845, y: 540 }, { x: 7885, y: 565 },
          { x: 8350, y: 634 }, { x: 8400, y: 634 }, { x: 8450, y: 634 }, { x: 8495, y: 634 },
          { x: 8625, y: 470 }, { x: 8675, y: 420 }, { x: 8725, y: 415 }, { x: 8775, y: 445 },
          { x: 8865, y: 625 }, { x: 9115, y: 625 },
          // Zone 6 Fast Terraced Boulder Spring & Ledges
          { x: 9665, y: 428 }, { x: 9720, y: 428 },
          { x: 9955, y: 372 }, { x: 10015, y: 372 },
          // Zone 7 COLOSSAL 1,825px Sunset Finale Super-Cannon coin stream!
          { x: 10485, y: 365 }, { x: 10635, y: 325 }, { x: 11040, y: 295 }, { x: 11385, y: 345 }, { x: 11645, y: 425 },
          { x: 11965, y: 575 }, { x: 12020, y: 575 },
          // Secret Sky-to-Space Stairway subtle golden breadcrumbs!
          { x: 8820, y: 392 }, { x: 9000, y: 268 }, { x: 8790, y: 142 }, { x: 8770, y: -108 },
          { x: 8750, y: -358 }, { x: 8945, y: -482 }, { x: 8740, y: -608 }, { x: 8745, y: -858 },
          { x: 8750, y: -1108 }, { x: 8752, y: -1358 }, { x: 8758, y: -1608 }, { x: 8765, y: -1858 }
        ],

        shields: [
          { x: 6975, y: 615 }
        ]
      },

      /* =====================================================================
       * LEVEL 1-4: BILLABONG CROSSING (10,850px Spacious Turquoise Creek!)
       * Features: MONSTER 280-290px Saltwater Crocodiles, Multi-Tier Vertical
       *           Sky Paperbark Canopies, High Waterfall Zip-Line, Super-Cannon,
       *           Swinging Mossy Wrecking-Log & High-Speed Whitewater Rapids Raft!
       * =================================================================== */
      '1-4': {
        id: '1-4',
        nextLevelId: '1-5',
        name: '1-4 BILLABONG CROSSING',
        musicTrack: 'billabong',
        stageId: 'dusk',
        bgKey: 'storyBgBillabong',
        isBillabong: true,
        allowVerticalCam: true,
        hasTopCanopy: false,
        entryTransition: { type: 'creek_splash' },
        exitTransition: { type: 'ridge_sprint', label: '1-5 RIDGE ▶' },
        waterY: 690,
        // Steep Downhill Whitewater Rapids Elevation Profile (Upper Billabong y=690 -> 2 Waterfall Cascades -> Lower Lagoon y=1120!)
        waterProfile: [
          { x: 0, y: 690 },
          { x: 6840, y: 690 },
          { x: 7420, y: 815 },
          { x: 7500, y: 865 },
          { x: 8120, y: 985 },
          { x: 8200, y: 1035 },
          { x: 8880, y: 1120 },
          { x: 10950, y: 1120 }
        ],
        worldWidth: 10850,
        groundY: 690,
        spawn: { x: 110, y: 660 },
        checkpointX: 4160,
        summitCheckpointX: 6385,
        goalX: 10725,

        // 7 Spacious Mossy Sandstone Creek Banks (spread generously with wide monster croc lagoons!)
        solids: [
          { x: 0, y: 660, w: 595, h: 280 },        // Zone 1: Paperbark Landing
          { x: 1630, y: 655, w: 530, h: 285 },     // Zone 2a: Echidna Riverbank
          { x: 3740, y: 650, w: 600, h: 290 },     // Zone 2b/3a: Friendly Platypus Cove & Checkpoint #1!
          { x: 5350, y: 640, w: 350, h: 300 },     // Zone 3b: Waterfall Mid-Rock Landing
          { x: 6240, y: 650, w: 400, h: 290 },     // Zone 4a: West Rapids Pier & Checkpoint #2!
          { x: 9310, y: 1092, w: 440, h: 308 },    // Zone 4b/5a: Lower Emerald Lagoon Pier (Flush Rapids Arrival!)
          { x: 10510, y: 1060, w: 340, h: 340 }    // Zone 5b: Lower Lagoon Campfire Goal!
        ],

        platforms: [
          // Zone 1 Multi-Tier Vertical Paperbark Canopy (Pink Lotus #1 -> Mid Bough -> High Sky Canopy!)
          { x: 1365, y: 455, w: 185, h: 20 },
          { x: 1495, y: 260, w: 205, h: 20 },      // High Sky Bough holding Gum Star #1!
          // Zone 2 High Sky Paperbark Bridge above Monster Crocodile Lagoon (vault off Lotus #2!)
          { x: 2985, y: 325, w: 230, h: 20 },
          // Zone 3 High Waterfall Sky Cliff Ledge (launches straight into High Sky Zip-Line!)
          { x: 4510, y: 345, w: 175, h: 20 },
          // Zone 4 Elevated Whitewater Rapids Timber Bridges (jump up off the rushing raft & drop right back onto it!)
          { x: 7515, y: 745, w: 205, h: 20 },
          { x: 8210, y: 920, w: 225, h: 20 }
        ],

        // Clean Billabong focus (crocs, lily pads, lotus springs & rapids) — no random dash walls/rings!
        dashGates: [],
        dashRings: [],

        tunnels: [],
        movingPlatforms: [],
        crumblePlatforms: [],

        crates: [
          { x: 245, y: 528, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 1965, y: 520, w: 44, h: 44, reward: 'shield' },
          { x: 3080, y: 198, w: 44, h: 44, reward: 'coins', count: 8 }, // High Sky Lagoon bonus crate!
          { x: 6300, y: 518, w: 44, h: 44, reward: 'coins', count: 6 },
          { x: 7595, y: 620, w: 44, h: 44, reward: 'coins', count: 8 }, // Mid-Rapids Bridge #1 bonus crate!
          { x: 9495, y: 958, w: 44, h: 44, reward: 'coins', count: 6 }
        ],

        springs: [
          // Zone 1 Vertical Canopy Spring on Mid Bough -> vaults straight up to High Sky Bough (y=260)!
          { x: 1435, y: 419, w: 54, h: 36 }
        ],

        leafBounces: [],
        bounceWebs: [],
        updrafts: [],
        geysers: [],
        boulderSpawners: [],
        chillCamps: [],
        decoyBushes: [],

        // BUOYANT SINKING BILLABONG LILY PADS (Generous, breezy creek spacing!)
        lilyPads: [
          // Zone 1: Wide airy 3-pad skip into Pink Lotus #1
          { x: 690, y: 682, w: 108, sinkDur: 0.90 },
          { x: 900, y: 682, w: 108, sinkDur: 0.90 },
          { x: 1110, y: 682, w: 108, sinkDur: 0.90 },
          // Zone 2: Mid-lagoon stepping pad between Monster Croc #1 & Pink Lotus #2
          { x: 2740, y: 682, w: 108, sinkDur: 0.95 },
          // Zone 3: Lower backup stepping stone past Monster Croc #3 beneath High Sky Zip-Line
          { x: 5185, y: 682, w: 106, sinkDur: 0.90 },
          // Zone 5 (Lower Lagoon y=1120): Final sprint lily pad into Monster Croc #4!
          { x: 9830, y: 1112, w: 108, sinkDur: 0.90 }
        ],

        // BLOOMING PINK AUSTRALIAN WATER-LILY BOUNCE-PADS (Full soaring vertical arcs reaching every sky ledge!)
        lotusPads: [
          { x: 1300, y: 676, w: 88, h: 32, power: 1040 }, // Zone 1 -> Mid Paperbark Bough (y=455) & High Sky Climb!
          { x: 2920, y: 676, w: 88, h: 32, power: 1265 }, // Zone 2 -> Soars cleanly onto Sky Lagoon Bridge (y=325)!
          { x: 3580, y: 676, w: 88, h: 32, power: 920 },  // Zone 2 -> Clean bounce onto Platypus Cove Bank!
          { x: 4435, y: 676, w: 88, h: 32, power: 1235 }, // Zone 3 -> Soars cleanly onto High Waterfall Sky Ledge (y=345)!
          { x: 5755, y: 676, w: 88, h: 32, power: 1010 }, // Zone 3 -> Launches straight into Waterfall Super-Cannon!
          { x: 10375, y: 1106, w: 88, h: 32, power: 1020 } // Zone 5 -> Final Lower Lagoon Lotus Vault to Goal!
        ],

        // MASSIVE MONSTER AUSTRALIAN SALTWATER CROCODILES (275-290px huge rideable backs & snapping jaws!)
        crocodiles: [
          { x: 2295, y: 674, w: 280, minX: 2235, maxX: 2430, speed: 62, dir: 1, cycleDur: 3.6, offset: 0.0 },
          { x: 3175, y: 674, w: 285, minX: 3110, maxX: 3285, speed: 64, dir: -1, cycleDur: 3.5, offset: 1.6 },
          { x: 4785, y: 674, w: 280, minX: 4725, maxX: 4895, speed: 68, dir: 1, cycleDur: 3.4, offset: 0.9 },
          { x: 10010, y: 1104, w: 290, minX: 9965, maxX: 10075, speed: 60, dir: -1, cycleDur: 3.4, offset: 0.5 }
        ],

        // HIGH-SPEED STEEP WHITEWATER RAPIDS RAFT (Wider 390px deck, BIG cascade airtime & elevated bridges!)
        riverBarges: [
          {
            id: '1-4-overdrive-barge',
            x: 6660,
            y: 670,
            w: 390,
            endX: 8920, // Barge bow reaches 8920+390 = 9310 -> splashes flush into Lower Lagoon Pier!
            speed: 270
          }
        ],

        // INTENSE STEEP RAPIDS OVERHEAD LOGS (↓ DUCK under OR JUMP RIGHT ON TOP for LOG RIDE! +3!)
        rapidsLogs: [
          { x: 7275, y: 672, w: 150, h: 52, label: '↓ DUCK / HOP!' },
          { x: 7945, y: 838, w: 155, h: 52, label: '↓ DUCK / HOP!' }
        ],

        // JAGGED WHITEWATER RIVER ROCKS (JUMP cleanly as the raft tears past for RAPIDS HOP! +2!)
        rapidsRocks: [
          { x: 7075, y: 688, w: 58, h: 56 },
          { x: 7755, y: 856, w: 58, h: 56 },
          { x: 8565, y: 1024, w: 58, h: 56 }
        ],

        // WHOLESOME FRIENDLY AUSTRALIAN PLATYPUS COVE (Zone 2b — wave for +10 Coins & Heart/Shield!)
        platypuses: [
          { x: 3930, y: 650 }
        ],

        // HIGH SKY WATERFALL ZIP-LINE (Soars way up at y=245..415 high above Monster Croc #3!)
        zipLines: [
          { x1: 4655, y1: 245, x2: 5415, y2: 415, speed: 495 }
        ],

        // SWINGING MOSSY EUCALYPTUS WRECKING-LOG + WATERFALL SUPER-CANNON (Zone 3!)
        canyonGates: [
          { pivotX: 6155, pivotY: 26, length: 340, maxAngle: 0.72, speed: 1.85, phase: 0.7, radius: 38, style: 'creek' }
        ],

        launchBarrels: [
          // Time past the Swinging Mossy Wrecking-Log to blast cleanly through Star #2 onto West Rapids Pier!
          { x: 5905, y: 495, angle: 0.90, power: 600, flightTime: 1.08, bobAmp: 4 }
        ],

        echidnas: [
          { x: 1835, minX: 1715, maxX: 1965, speed: 92, leapHeight: 128 }
        ],

        enemies: [
          { kind: 'patrol', x: 365, y: 660, minX: 215, maxX: 525, speed: 78 },
          // High-sky Magpie soaring near the upper Paperbark Canopy (stompable mid-vault!)
          { kind: 'glider', x: 1755, baseY: 340, minX: 1640, maxX: 1885, speed: 92 },
          // Sky Magpie above the Elevated Monster-Croc Lagoon Bridge!
          { kind: 'glider', x: 3110, baseY: 195, minX: 2980, maxX: 3250, speed: 96 },
          // Magpie crossing beneath High Sky Waterfall Zip-Line!
          { kind: 'glider', x: 5040, baseY: 425, minX: 4865, maxX: 5215, speed: 102 },
          // Lower Lagoon Pier patrol + Final Goal Magpie
          { kind: 'patrol', x: 9525, y: 1092, minX: 9375, maxX: 9685, speed: 84 },
          { kind: 'glider', x: 10420, baseY: 915, minX: 10310, maxX: 10525, speed: 96 }
        ],

        ambushZones: [],
        stampedeZones: [],
        segments: [],

        // 3 High-Skill Collectible Gum Stars!
        stars: [
          { id: 0, x: 1595, y: 195 }, // Star #1: Climb all the way up into the High Sky Paperbark Canopy!
          { id: 1, x: 6215, y: 372 }, // Star #2: Time Waterfall Super-Cannon past the Swinging Mossy Wrecking-Log!
          { id: 2, x: 8320, y: 855 }  // Star #3: Leap off Cascade #2 onto Elevated Rapids Bridge #2!
        ],

        coins: [
          // Zone 1 Lily-Pad Skipping Arcs & High Sky Paperbark Canopy Trail!
          { x: 740, y: 625 }, { x: 845, y: 585 }, { x: 950, y: 625 }, { x: 1055, y: 585 }, { x: 1160, y: 625 },
          { x: 1350, y: 545 }, { x: 1410, y: 412 }, { x: 1540, y: 215 }, { x: 1650, y: 215 },
          // Zone 2 Monster Croc Lagoon & Sky Bridge Trail!
          { x: 2430, y: 590 }, { x: 2795, y: 615 }, { x: 2965, y: 475 },
          { x: 3035, y: 280 }, { x: 3100, y: 280 }, { x: 3165, y: 280 },
          { x: 3320, y: 590 }, { x: 3630, y: 535 },
          // Zone 3 High Sky Waterfall Zip-Line & Super-Cannon Trail!
          { x: 4780, y: 295 }, { x: 4880, y: 318 }, { x: 4980, y: 340 }, { x: 5080, y: 362 }, { x: 5180, y: 385 },
          { x: 5810, y: 560 }, { x: 6045, y: 410 }, { x: 6320, y: 440 },
          // Zone 4 HIGH-ENERGY WHITEWATER RAPIDS GOLDEN TRAILS (rock-hops, cascade air arches & bridge runs!)
          { x: 7075, y: 618 }, { x: 7135, y: 632 },
          { x: 7315, y: 742 }, { x: 7375, y: 754 },
          { x: 7555, y: 700 }, { x: 7615, y: 700 }, { x: 7675, y: 700 }, // Bridge #1 golden run!
          { x: 7755, y: 786 }, { x: 7815, y: 800 },
          { x: 7990, y: 908 }, { x: 8050, y: 920 },
          { x: 8250, y: 875 }, { x: 8385, y: 875 }, // Bridge #2 flanking Star #3!
          { x: 8565, y: 952 }, { x: 8635, y: 965 },
          // Zone 5 Lower Emerald Lagoon Monster Croc & Final Lotus Vault!
          { x: 9885, y: 1050 }, { x: 10150, y: 1020 }, { x: 10420, y: 960 }, { x: 10465, y: 915 },
          { x: 10590, y: 1015 }, { x: 10655, y: 1015 }
        ],

        shields: [
          { x: 6545, y: 580 } // Pre-Rapids Vegemite Shield right on the West Pier!
        ]
      },

      /* =====================================================================
       * LEVEL 1-5: WARNING SIGN RIDGE (Multi-Tier Vertical Outback Fortress +
       *            Twin Alpha Boss Arena + Cinematic Moonlit Vine-Drop to 1-6!)
       * =================================================================== */
      '1-5': {
        id: '1-5',
        nextLevelId: '1-6',
        name: '1-5 WARNING SIGN RIDGE',
        musicTrack: 'gorge',
        stageId: 'dusk',
        bgKey: 'storyBgRidge',
        isRidge: true,
        allowVerticalCam: true,
        hasTopCanopy: false,
        entryTransition: { type: 'ridge_arrive' },
        exitTransition: { type: 'hollow_descent', label: '1-6 HOLLOW ▼' },
        worldWidth: 6820,
        groundY: 660,
        spawn: { x: 115, y: 660 },
        checkpointX: 2375,
        summitCheckpointX: 5255,
        goalX: 6535,

        // Rugged Iron-Riveted Outback Fortress Cliffs Ascending to the Twin Alpha Summit & Moonlit Hollow Drop-Off!
        solids: [
          { x: 0, y: 660, w: 540, h: 280 },        // Zone 1a: Billabong Ridge Trailhead & Warning Sign Catapult #1
          { x: 850, y: 615, w: 510, h: 325 },      // Zone 1b: Lower Watchtower Base (climbs WAY up into twilight sky!)
          // (Zone 2a: x 1360..1860 is the Crumbling Suspension Bridge Gorge!)
          { x: 1860, y: 620, w: 620, h: 320 },     // Zone 2b: Mid-Fortress Courtyard, Echidna & Checkpoint #1
          // (Zone 2c: x 2480..2860 is the Timed Warning Sign Catapult #2 Abyss!)
          { x: 2860, y: 580, w: 580, h: 360 },     // Zone 3a: Outer Fortress Ramparts (vertical spire climb!)
          { x: 3440, y: 525, w: 440, h: 415 },     // Zone 3b: Upper Lookout Ramparts & Catapult #3 -> Zip-Line!
          // (Zone 3c: x 3880..4510 is the High Sky Fortress Zip-Line Chasm!)
          { x: 4510, y: 600, w: 850, h: 340 },     // Zone 4a: Fortress Approach & Checkpoint #2 (Pre-Boss Shield!)
          { x: 5360, y: 600, w: 1215, h: 340 }     // Zone 4b: TWIN ALPHA BOSS ARENA (5430..6250) -> REAL CLIFF DROP-OFF at x=6575!
        ],

        platforms: [
          // Zone 1b Multi-Tier Watchtower Spire (climbs high into twilight sky!)
          { x: 1155, y: 445, w: 175, h: 20 },
          { x: 1005, y: 245, w: 185, h: 20 },      // Upper Sky Watchtower Battlement!
          // Zone 2c Sky-High Fortress Catwalk (double-jump off Catapult #2 peak!)
          { x: 2740, y: 235, w: 185, h: 20 },
          // Zone 3a/b Multi-Tier Citadel Ramparts climbing to Sky Zip-Line!
          { x: 3175, y: 420, w: 175, h: 20 },
          { x: 3395, y: 225, w: 220, h: 20 },      // High Sky Citadel Battlement launching into Sky Zip-Line!
          // Zone 4a Multi-Tier Approach Overlook climbing to Sky Star #2!
          { x: 4615, y: 465, w: 165, h: 20 },
          { x: 4775, y: 290, w: 180, h: 20 },      // High Approach Sky Overlook holding Gum Star #2!
          // Zone 4b TWIN ALPHA ARENA Tactical Side Perches (145px height -> easy dodge & aerial stomp setup!)
          { x: 5505, y: 455, w: 150, h: 20 },
          { x: 6025, y: 455, w: 150, h: 20 }
        ],

        // Curated High-Ridge Canyon Dash Reset leading toward Gum Star #2!
        dashGates: [],
        dashRings: [
          { x: 4210, y: 375, dir: 1, boostVx: 575, boostVy: -245 }
        ],

        tunnels: [],
        movingPlatforms: [],

        // Crumbling Timber Suspension Bridge across Zone 2a Gorge!
        crumblePlatforms: [
          { x: 1410, y: 595, w: 115, h: 20 },
          { x: 1565, y: 595, w: 115, h: 20 },
          { x: 1720, y: 595, w: 115, h: 20 }
        ],

        crates: [
          { x: 205, y: 530, w: 44, h: 44, reward: 'coins', count: 5 },
          { x: 1075, y: 120, w: 44, h: 44, reward: 'coins', count: 8 }, // Upper Sky Watchtower crate!
          { x: 2295, y: 492, w: 44, h: 44, reward: 'shield' },
          { x: 3485, y: 100, w: 44, h: 44, reward: 'coins', count: 8 }, // Sky Citadel crate!
          { x: 4950, y: 472, w: 44, h: 44, reward: 'coins', count: 6 }
        ],

        // Tactical Vertical Climb & Arena Edge Springs!
        springs: [
          { x: 1255, y: 409, w: 54, h: 36 }, // Zone 1b Watchtower Vertical Climb Spring -> y=245!
          { x: 3275, y: 384, w: 54, h: 36 }, // Zone 3a Citadel Vertical Climb Spring -> y=225 Sky Battlement!
          { x: 4705, y: 429, w: 54, h: 36 }, // Zone 4a Approach Spring -> y=290 Sky Overlook & Star #2!
          { x: 5458, y: 564, w: 54, h: 36 }, // Twin Alpha Arena Left Spring
          { x: 6168, y: 564, w: 54, h: 36 }  // Twin Alpha Arena Right Spring
        ],

        // SPRING-LOADED GIANT DROP-BEAR WARNING SIGN CATAPULTS (Exhilarating diagonal mountain flings!)
        signFlips: [
          { x: 492, y: 660, dir: 1, vx: 515, vy: 870 },  // Zone 1a -> Flings cleanly across 310px gorge onto Watchtower!
          { x: 2430, y: 620, dir: 1, vx: 550, vy: 905 }, // Zone 2b -> Flings past Wrecking-Boulder through Star #1!
          { x: 3820, y: 525, dir: 1, vx: 380, vy: 740 }  // Zone 3b -> Launches straight into Mid Fortress Zip-Line!
        ],

        // GIANT SWINGING IRON-BANDED FORTRESS WRECKING-BOULDER guarding Ridge Catapult #2!
        canyonGates: [
          { pivotX: 2680, pivotY: 24, length: 350, maxAngle: 0.72, speed: 1.78, phase: 0.4, radius: 40, style: 'canyon' }
        ],

        // DUAL-TIER FORTRESS STEEL ZIP-LINES (High Sky Citadel Zip-Line + Lower Catapult Zip-Line!)
        zipLines: [
          { x1: 3625, y1: 165, x2: 4585, y2: 395, speed: 515 }, // High Sky Citadel Express Zip-Line!
          { x1: 3945, y1: 350, x2: 4545, y2: 475, speed: 470 }  // Lower Rampart Zip-Line!
        ],

        leafBounces: [],
        bounceWebs: [],
        updrafts: [],
        geysers: [],
        launchBarrels: [],
        boulderSpawners: [],
        chillCamps: [],
        decoyBushes: [],

        // Spacious open-sky Echidna courtyard!
        echidnas: [
          { x: 2050, minX: 1930, maxX: 2210, speed: 94, leapHeight: 132 }
        ],

        // Stomp-Friendly Ridge Defenders (125-135px Magpie heights & uncluttered patrol lanes!)
        enemies: [
          { kind: 'patrol', x: 325, y: 660, minX: 230, maxX: 430, speed: 76 },
          { kind: 'glider', x: 1035, baseY: 485, minX: 900, maxX: 1140, speed: 94 },
          { kind: 'glider', x: 1625, baseY: 465, minX: 1475, maxX: 1775, speed: 98 },
          { kind: 'patrol', x: 3055, y: 580, minX: 2920, maxX: 3195, speed: 82 },
          { kind: 'glider', x: 3585, baseY: 395, minX: 3475, maxX: 3735, speed: 96 },
          { kind: 'glider', x: 4245, baseY: 455, minX: 4075, maxX: 4415, speed: 102 },
          { kind: 'patrol', x: 4920, y: 600, minX: 4800, maxX: 5065, speed: 84 }
        ],

        ambushZones: [],
        stampedeZones: [],
        segments: [],

        // SEAMLESS IN-LEVEL TWIN ALPHA DROP BEAR BOSS ARENA!
        bossArenas: [
          {
            id: '1-5-twin-alphas',
            startX: 5430,
            endX: 6250,
            floorY: 600,
            title: 'TWIN ALPHA DROP BEARS!',
            bosses: [
              { name: 'BRUISER', style: 'charger', x: 5980, hp: 4 },
              { name: 'RIPPER', style: 'pouncer', x: 6145, hp: 4 }
            ]
          }
        ],

        // 3 Collectible Gum Stars (Star #3 drops in the center of the Fortress Arena when both Alphas fall!)
        stars: [
          { id: 0, x: 2680, y: 385 }, // Star #1: Time Warning Sign Catapult #2 past the Swinging Wrecking-Boulder!
          { id: 1, x: 4865, y: 215 }  // Star #2: Spring up onto the High Twilight Sky Approach Overlook!
          // (Star #3 spawns triumphantly in the Boss Arena when BRUISER & RIPPER are defeated!)
        ],

        coins: [
          // Zone 1 Catapult #1 Arc & Upper Sky Watchtower Trail!
          { x: 575, y: 505 }, { x: 655, y: 455 }, { x: 735, y: 455 }, { x: 805, y: 495 },
          { x: 1045, y: 200 }, { x: 1100, y: 200 }, { x: 1155, y: 200 },
          // Zone 2 Suspension Bridge, Catapult #2 & Sky Catwalk!
          { x: 1465, y: 548 }, { x: 1620, y: 548 }, { x: 1775, y: 548 },
          { x: 2530, y: 445 }, { x: 2600, y: 385 }, { x: 2785, y: 190 }, { x: 2855, y: 190 },
          // Zone 3 Sky Citadel Zip-Line & Lower Zip-Line Trails!
          { x: 3440, y: 180 }, { x: 3530, y: 180 },
          { x: 3820, y: 235 }, { x: 3980, y: 270 }, { x: 4140, y: 305 }, { x: 4300, y: 340 },
          { x: 4050, y: 412 }, { x: 4160, y: 438 }, { x: 4280, y: 465 },
          // Zone 4 High Approach Overlook & Victory Trail to Moonlit Hollow Vine-Drop!
          { x: 4815, y: 245 }, { x: 4915, y: 245 },
          { x: 6365, y: 555 }, { x: 6425, y: 555 }
        ],

        shields: [
          { x: 5150, y: 530 } // Fresh Vegemite Shield right before Checkpoint #2 & Twin Alpha Boss Fight!
        ]
      },

      /* =====================================================================
       * STAGE 1-6: BRAMBLE HOLLOW (Tall Multi-Tier Moonlit Forest Hollow!)
       * Features: Graceful Weighty Canopy Vine Swings, Ground-Level Red-Bellied
       *           Black Snakes, Overhead Moonlit Drop Bears, Moonlit Silk Bounce
       *           Webs, High-to-Low Forest Zip-Line, Hollow Log Tunnel, Canopy
       *           Lift, Colossal Super-Cannon & Sky-High Secret Gum-Leaf Switch!
       * =================================================================== */
      '1-6': {
        id: '1-6',
        name: '1-6 BRAMBLE HOLLOW',
        musicTrack: 'hollow',
        stageId: 'night',
        bgKey: 'storyBgHollow',
        isHollow: true,
        allowVerticalCam: true,
        canopyTopY: -220,
        hasTopCanopy: true,
        worldWidth: 12650,
        groundY: 640,
        spawn: { x: 135, y: 640 },
        nextLevelId: '1-7',
        entryTransition: { type: 'hollow_arrive' },
        exitTransition: { type: 'ember_ascent', label: '1-7 CAMP ▶' },
        checkpoints: [
          { x: 4075, label: 'MOONLIT CANOPY' },
          { x: 6785, label: 'STARLIT VINES' },
          { x: 9440, label: 'FALSE SUMMIT?' }
        ],
        checkpointX: 4075,
        goalX: 12360,

        solids: [
          // Zone 1: Moonlit Clearing (Ground Snake + Overhead Drop Bear + Silk Bounce Web) -> Giant Vine #1 Ravine
          { x: 0, y: 640, w: 940, h: 260 },

          // Zone 2: Hollow Log Tunnel + Ground Snake -> Crumbling Mossy Climb -> High Moonlit Tree Crown (y=235!)
          { x: 1470, y: 620, w: 740, h: 280 },
          { x: 2630, y: 495, w: 260, h: 405 },

          // Zone 3: Elevated Checkpoint #1 Canopy Plateau (y=360!) -> Soaring Forest Zip-Line -> Snake Hollow & Super-Cannon
          { x: 3930, y: 360, w: 410, h: 540 },
          { x: 4720, y: 620, w: 760, h: 280 },
          { x: 6170, y: 550, w: 690, h: 350 },

          // Zone 4: Grand Ascending Triple Vine Abyss (with mid-chasm mossy recovery spire!)
          { x: 7710, y: 635, w: 155, h: 265 },

          // Zone 5: Drop Bear + Snake Clearing -> Giant Vine -> TWIST: False-Summit Moonlit Ambush Plateau!
          { x: 8255, y: 580, w: 630, h: 320 },
          { x: 9365, y: 560, w: 675, h: 340 },

          // Zone 6 (TWIST FINALE): Crumbling Chasm -> Mid-Pillar Relic Gate -> Chained Twin Barrels -> Crimson Twilight Ridge!
          { x: 10660, y: 510, w: 340, h: 390 },
          { x: 11320, y: 635, w: 150, h: 265 }, // Safety bounce-web spire beneath Mid-Air Barrel #3!
          { x: 11810, y: 540, w: 840, h: 360 }  // Crimson Twilight Ridge leading solidly into 1-7 Campfire!
        ],

        platforms: [
          // Zone 1 High Moonlit Bough (bounce straight up off Silk Bounce Web #1!)
          { x: 670, y: 345, w: 205, h: 20 },
          // Zone 2 HIGH TREETOP LAUNCH CROWN (y=215 — bounce off Web #2 to swing way up in the starry canopy!)
          { x: 2745, y: 215, w: 205, h: 20 },
          // Zone 2 Lower Safety Mossy Bough beneath High Vine Gorge
          { x: 3320, y: 555, w: 165, h: 20 },
          // Zone 3 High Route Upper Tree-Bridge (reached via Vertical Canopy Lift!)
          { x: 5005, y: 325, w: 295, h: 20 },
          // Zone 4 TOWERING SKY-HIGH SECRET CANOPY SANCTUARY holding the Gum-Leaf Switch!
          { x: 7690, y: 20, w: 210, h: 20 },
          // Zone 5 High Moonlit Bonus Bough (185px clearance above Snake #5!)
          { x: 8515, y: 395, w: 170, h: 20 },
          // Zone 6 Bonus High Bough above Mid-Chasm Pillar!
          { x: 10745, y: 315, w: 150, h: 20 }
        ],

        // Curated Hollow Relic Seals (Upper Canopy & Zone 6 Mid-Chasm Pillar!)
        dashGates: [
          { x: 4160, y: 250, w: 36, h: 110, style: 'hollow', rewardCoins: 14 },
          { x: 10725, y: 400, w: 36, h: 110, style: 'hollow', rewardCoins: 14 }
        ],
        dashRings: [],

        // Zone 2 Hollow Moonlit Log Slide Tunnel (Drop Bear plunges on roof while you slide-KO Snake #2!)
        tunnels: [
          { x: 1640, y: 516, w: 190, h: 48 }
        ],

        // Zone 3 Vertical Moving Moonlit Canopy Lift (dual high/low route!)
        movingPlatforms: [
          { x: 4820, y: 465, w: 118, h: 20, axis: 'y', minY: 315, maxY: 485, speed: 92 }
        ],

        // Zone 2 & Zone 6 Crumbling Mossy Bridges!
        crumblePlatforms: [
          { x: 2265, y: 560, w: 120, h: 22 },
          { x: 2445, y: 510, w: 125, h: 22 },
          // Zone 6 Deep Bramble Chasm Crumbling Stepping-Stones!
          { x: 10110, y: 550, w: 116, h: 22 },
          { x: 10295, y: 525, w: 116, h: 22 },
          { x: 10480, y: 500, w: 116, h: 22 }
        ],

        // Shimmering Moonlit Orb-Weaver Silk Bounce Webs (Vaults you way up into the vertical treetops!)
        bounceWebs: [
          { x: 785, y: 592, w: 106, h: 48 },   // Zone 1: Optional vault up to High Moonlit Bough (y=345) & Vine #1!
          { x: 2745, y: 447, w: 110, h: 48 },  // Zone 2: Rockets you up onto High Treetop Launch Crown (y=215)!
          { x: 3350, y: 507, w: 104, h: 48 },  // Zone 2: Safety lower bounce web launching straight back up to Vine #3!
          { x: 7735, y: 587, w: 106, h: 48 },  // Zone 4: Mid-abyss recovery web bouncing right back up into Vine #6!
          { x: 11342, y: 587, w: 106, h: 48 }  // Zone 6: Recovery bounce web straight back up into Mid-Air Barrel #3!
        ],

        leafBounces: [],
        updrafts: [],
        geysers: [],
        boulderSpawners: [],
        campfireBears: [],
        dancingKoalas: [],
        signFlips: [],
        bossArenas: [],

        // THE BIG TWIST: False-Summit Moonlit Drop Bear Ambush right where players think the level ends!
        ambushZones: [
          {
            id: '1-6-false-summit-ambush',
            startX: 9485,
            endX: 9995,
            targetCount: 7,
            classicStyle: true,
            title: 'WAIT — MOONLIT TRAP!!',
            subtitle: 'SURVIVE OR KO 7 DROP BEARS!'
          }
        ],
        stampedeZones: [],
        segments: [],

        // SOARING HIGH-TO-LOW MOONLIT FOREST ZIP-LINE (Streaks down from Checkpoint #1 Canopy Plateau!)
        zipLines: [
          { x1: 4295, y1: 215, x2: 4935, y2: 455, speed: 515 }
        ],

        // Moonlit Canopy Decoy Bushes (rustle eerily overhead alongside real Drop Bears!)
        decoyBushes: [
          { x: 560, rustleTrigger: true },
          { x: 2035, rustleTrigger: true },
          { x: 4240, rustleTrigger: true },
          { x: 8420, rustleTrigger: true },
          { x: 11960, rustleTrigger: true }
        ],

        // GRACEFUL, WEIGHTY MASSIVE CANOPY VINES (Smooth rhythmic pendulum + brisker late-hollow swings!)
        swingVines: [
          // Zone 1: First Massive Moonlit Canopy Swing (spans 530px ravine!)
          { x: 1205, topY: 48, length: 375, maxAngle: 1.08, speed: 1.68 },
          // Zone 2: HIGH-ALTITUDE TWIN SKY VINES (soaring high in the vertical moonlit canopy!)
          { x: 3175, topY: -165, length: 385, maxAngle: 1.10, speed: 1.72 },
          { x: 3665, topY: -125, length: 390, maxAngle: 1.10, speed: 1.72 },
          // Zone 4: GRAND ASCENDING TRIPLE VINE ABYSS (climbs higher into the starry canopy -> Sky Secret Switch!)
          { x: 7075, topY: 35, length: 385, maxAngle: 1.12, speed: 1.76 },
          { x: 7560, topY: -115, length: 395, maxAngle: 1.14, speed: 1.78 },
          { x: 8050, topY: -65, length: 390, maxAngle: 1.12, speed: 1.76 },
          // Zone 5: Giant Vine Swing onto the False-Summit Ambush Plateau!
          { x: 9125, topY: 48, length: 375, maxAngle: 1.08, speed: 1.72 }
        ],

        // GROUND-LEVEL AUSTRALIAN RED-BELLIED BLACK SNAKES (100% flush with mossy ground!)
        snakes: [
          { kind: 'ground', x: 465, y: 640, minX: 315, maxX: 600, speed: 102, dir: -1 },
          { kind: 'ground', x: 1995, y: 620, minX: 1865, maxX: 2075, speed: 112, dir: -1 },
          { kind: 'ground', x: 4975, y: 620, minX: 4800, maxX: 5115, speed: 116, dir: -1 },
          { kind: 'ground', x: 6640, y: 550, minX: 6530, maxX: 6755, speed: 118, dir: -1 },
          { kind: 'ground', x: 8485, y: 580, minX: 8320, maxX: 8625, speed: 122, dir: -1 },
          // Zone 6 Mid-Pillar & Final Crimson Ridge Snakes!
          { kind: 'ground', x: 10855, y: 510, minX: 10775, maxX: 10915, speed: 124, dir: -1 },
          { kind: 'ground', x: 12075, y: 540, minX: 11960, maxX: 12175, speed: 128, dir: -1 }
        ],

        // THORNY MOONLIT BRAMBLE PATCHES (Crisp hops — never crowding vine takeoff edges!)
        brambles: [
          { x: 2115, y: 596, w: 66, h: 24 },
          { x: 5215, y: 596, w: 82, h: 24 },
          { x: 8715, y: 556, w: 80, h: 24 },
          { x: 12210, y: 516, w: 72, h: 24 }
        ],

        // SKY-HIGH HIDDEN SECRET GUM-LEAF SWITCH (MEGA SWING off High Vine #5 onto y=20 Secret Sanctuary!)
        leafSwitch: { x: 7795, y: -28 },

        // ZONE 3 SUPER-CANNON + ZONE 6 CHAINED TWIN LAUNCH BARREL FINALE!
        launchBarrels: [
          { x: 5415, y: 535, angle: 1.03, power: 860, flightTime: 1.40, autoFire: false, bobAmp: 6 },
          // Zone 6 Twin-Barrel Chain: Barrel #2 launches straight past Ram #3 into Mid-Air Barrel #3!
          { x: 10960, y: 430, angle: 0.90, power: 840, flightTime: 1.15, autoFire: false, bobAmp: 6 },
          { x: 11395, y: 205, angle: 1.28, power: 535, flightTime: 0.65, autoFire: false, bobAmp: 8 }
        ],
        canyonGates: [
          // Zone 3 Counter-Phased Twin Swinging Bramble-Rams!
          { pivotX: 5770, pivotY: 56, length: 320, maxAngle: 0.72, speed: 1.88, phase: 0.4, radius: 38, style: 'hollow' },
          { pivotX: 6025, pivotY: 72, length: 295, maxAngle: 0.68, speed: 1.98, phase: 3.5, radius: 34, style: 'hollow' },
          // Zone 6 Twin-Barrel Gauntlet Swinging Bramble-Rams!
          { pivotX: 11175, pivotY: 36, length: 245, maxAngle: 0.68, speed: 1.94, phase: 0.8, radius: 34, style: 'hollow' },
          { pivotX: 11665, pivotY: -50, length: 240, maxAngle: 0.68, speed: 2.04, phase: 2.4, radius: 34, style: 'hollow' }
        ],

        crates: [
          { x: 750, y: 218, w: 44, h: 44, reward: 'coins', count: 6 },   // Zone 1 High Bough crate!
          { x: 4165, y: 232, w: 44, h: 44, reward: 'shield' },          // Checkpoint #1 Shield crate!
          { x: 5130, y: 200, w: 44, h: 44, reward: 'coins', count: 8 }, // Zone 3 High Tree-Bridge crate!
          { x: 8578, y: 268, w: 44, h: 44, reward: 'coins', count: 6 }, // Zone 5 High Bough crate!
          { x: 10798, y: 195, w: 44, h: 44, reward: 'coins', count: 8 } // Zone 6 Mid-Pillar High Bonus crate!
        ],

        springs: [],

        echidnas: [],

        // OVERHEAD MOONLIT DROP BEARS + High-Route Patrol & Swooping Nocturnal Sky Gliders!
        enemies: [
          // Top-Canopy Drop Bears plummeting from moonlit overhanging boughs!
          { kind: 'dropper', x: 645, canopyY: 82, triggerDist: 170, minX: 540, maxX: 760 },
          { kind: 'dropper', x: 1735, canopyY: 82, triggerDist: 178, minX: 1565, maxX: 1865 },
          { kind: 'dropper', x: 5155, canopyY: 82, triggerDist: 170, minX: 5035, maxX: 5205 },
          { kind: 'dropper', x: 6340, canopyY: 82, triggerDist: 175, minX: 6220, maxX: 6505 },
          { kind: 'dropper', x: 8640, canopyY: 82, triggerDist: 175, minX: 8535, maxX: 8700 },
          { kind: 'dropper', x: 12070, canopyY: 82, triggerDist: 185, minX: 11930, maxX: 12195 },
          // High-Route Canopy Patrol Bear on Zone 3 Upper Tree-Bridge
          { kind: 'patrol', x: 5155, y: 325, minX: 5035, maxX: 5270, speed: 94 },
          // Swooping Nocturnal Winged Bears soaring across the vertical gorges & Zone 6 Chasm!
          { kind: 'glider', x: 3420, baseY: 95, minX: 3280, maxX: 3560, speed: 102 },
          { kind: 'glider', x: 4610, baseY: 365, minX: 4460, maxX: 4770, speed: 106 },
          { kind: 'glider', x: 7795, baseY: 225, minX: 7660, maxX: 7935, speed: 112 },
          { kind: 'glider', x: 10340, baseY: 410, minX: 10175, maxX: 10515, speed: 116 }
        ],

        // 3 Collectible Gum Stars (Star #3 awarded by hitting the Sky-High Hidden Secret Gum-Leaf Switch!)
        stars: [
          { id: 0, x: 3420, y: -10 }, // Star #1: MEGA SWING high through the starry sky between High Vines #2 & #3!
          { id: 1, x: 5965, y: 360 }  // Star #2: Time Hollow Super-Cannon past the Twin Swinging Bramble-Rams!
          // (Star #3 awarded when you discover & hit the Sky-High Hidden Gum-Leaf Switch in Zone 4!)
        ],

        coins: [
          // Zone 1 High Bough & Massive Vine #1 Sweeping Arc!
          { x: 710, y: 300 }, { x: 810, y: 300 },
          { x: 1075, y: 410 }, { x: 1140, y: 448 }, { x: 1205, y: 462 }, { x: 1270, y: 448 }, { x: 1335, y: 410 },
          // Zone 2 Tunnel Exit, High Treetop Crown & High-Altitude Twin Vine Sky Arcs!
          { x: 1705, y: 585 }, { x: 1765, y: 585 },
          { x: 2795, y: 170 }, { x: 2885, y: 170 },
          { x: 3105, y: 195 }, { x: 3175, y: 235 }, { x: 3260, y: 185 },
          { x: 3590, y: 235 }, { x: 3665, y: 275 }, { x: 3750, y: 225 },
          // Zone 3 Soaring Forest Zip-Line River of Coins, High Tree-Bridge & Super-Cannon Arc!
          { x: 4420, y: 265 }, { x: 4525, y: 305 }, { x: 4630, y: 345 }, { x: 4735, y: 385 }, { x: 4840, y: 425 },
          { x: 5060, y: 280 }, { x: 5130, y: 280 }, { x: 5200, y: 280 },
          { x: 5795, y: 340 }, { x: 5890, y: 320 }, { x: 6090, y: 340 },
          // Zone 4 Grand Ascending Triple Vine Abyss & Starry Secret Switch Breadcrumb!
          { x: 6995, y: 405 }, { x: 7075, y: 445 }, { x: 7170, y: 385 },
          { x: 7475, y: 255 }, { x: 7560, y: 295 }, { x: 7650, y: 185 },
          { x: 7690, y: 95 }, { x: 7735, y: 25 }, // glowing breadcrumb pointing straight up to Sky Secret Switch!
          { x: 7970, y: 375 }, { x: 8050, y: 415 }, { x: 8140, y: 365 },
          // Zone 5 Giant Vine Arc onto False-Summit Ambush Plateau!
          { x: 9025, y: 415 }, { x: 9125, y: 458 }, { x: 9225, y: 415 },
          // Zone 6 Crumbling Stepping-Stones, Twin Launch Barrel Arcs & Final Ridge!
          { x: 10168, y: 505 }, { x: 10353, y: 480 }, { x: 10538, y: 455 },
          { x: 11105, y: 270 }, { x: 11225, y: 215 }, { x: 11315, y: 205 },
          { x: 11545, y: 155 }, { x: 11665, y: 155 }, { x: 11785, y: 210 },
          { x: 12195, y: 455 }, { x: 12265, y: 455 }
        ],

        shields: [
          { x: 6735, y: 495 }, // Fresh Vegemite Shield right before Checkpoint #2 & Ascending Starlit Vine Abyss!
          { x: 9515, y: 505 }  // Fresh Vegemite Shield right before Checkpoint #3 False-Summit Moonlit Ambush!
        ]
      },

      /* =====================================================================
       * SECRET STAGE 1-★: STARLIGHT STAMPEDE (High-Speed Night-Sky Eagle Flight!)
       * =================================================================== */
      '1-★': {
        id: '1-★',
        name: '1-★ STARLIGHT STAMPEDE',
        stageId: 'night',
        bgKey: 'storyBgStarlight',
        isStarlight: true,
        nextLevelId: '1-6'
      },

      /* =====================================================================
       * STAGE 1-7: RAINBOW CAMPFIRE (2D Sunset -> First-Person N64 3D Trip -> 2D Morning!)
       * =================================================================== */
      '1-7': {
        id: '1-7',
        name: '1-7 RAINBOW CAMPFIRE',
        stageId: 'dusk',
        isCampfireTrip: true,
        nextLevelId: '1-8'
      },

      /* =====================================================================
       * BONUS B1: VEGEMITE VAULT (25s Treasure Dash, Zero Pits!)
       * =================================================================== */
      B1: {
        id: 'B1',
        name: 'B1 VEGEMITE VAULT',
        stageId: 'daylight',
        bgKey: 'bgDay',
        isBonus: true,
        hasTopCanopy: true,
        timeLimit: 25,
        worldWidth: 1760,
        groundY: 690,
        spawn: { x: 105, y: 690 },
        checkpointX: null,
        goalX: 1620,

        solids: [{ x: 0, y: 690, w: 1760, h: 240 }],

        platforms: [
          { x: 250, y: 545, w: 185, h: 20 },
          { x: 520, y: 425, w: 200, h: 20 },
          { x: 815, y: 540, w: 195, h: 20 },
          { x: 1085, y: 415, w: 210, h: 20 },
          { x: 1365, y: 535, w: 165, h: 20 }
        ],

        // Single meaningful Treasury Smash Barrier guarding the final Vegemite Vault bonus!
        dashGates: [
          { x: 1245, y: 580, w: 36, h: 110, style: 'gum', rewardCoins: 14 }
        ],
        dashRings: [],

        tunnels: [],
        movingPlatforms: [],
        crumblePlatforms: [],
        leafBounces: [],
        updrafts: [],
        decoyBushes: [{ x: 380, rustleTrigger: true }, { x: 960, rustleTrigger: true }, { x: 1420, rustleTrigger: false }],

        crates: [
          { x: 320, y: 415, w: 44, h: 44, reward: 'coins', count: 8 },
          { x: 600, y: 295, w: 44, h: 44, reward: 'shield' },
          { x: 890, y: 410, w: 44, h: 44, reward: 'coins', count: 8 },
          { x: 1170, y: 285, w: 44, h: 44, reward: 'coins', count: 8 }
        ],

        springs: [
          { x: 180, y: 654, w: 54, h: 36 },
          { x: 460, y: 654, w: 54, h: 36 },
          { x: 755, y: 654, w: 54, h: 36 },
          { x: 1020, y: 654, w: 54, h: 36 },
          { x: 1310, y: 654, w: 54, h: 36 }
        ],

        echidnas: [],

        enemies: [
          { kind: 'patrol', x: 615, y: 690, minX: 525, maxX: 730, speed: 74 },
          { kind: 'patrol', x: 1180, y: 690, minX: 1085, maxX: 1290, speed: 80 }
        ],

        ambushZones: [],
        segments: [],

        stars: [
          { id: 0, x: 486, y: 312 },
          { id: 1, x: 912, y: 320 },
          { id: 2, x: 1338, y: 300 }
        ],

        coins: [
          { x: 208, y: 540 }, { x: 208, y: 490 }, { x: 208, y: 440 },
          { x: 275, y: 502 }, { x: 320, y: 502 }, { x: 365, y: 502 }, { x: 410, y: 502 },
          { x: 486, y: 510 }, { x: 486, y: 455 }, { x: 486, y: 400 },
          { x: 550, y: 382 }, { x: 595, y: 382 }, { x: 640, y: 382 }, { x: 685, y: 382 },
          { x: 782, y: 520 }, { x: 782, y: 465 }, { x: 782, y: 410 },
          { x: 845, y: 496 }, { x: 890, y: 496 }, { x: 935, y: 496 }, { x: 980, y: 496 },
          { x: 1046, y: 510 }, { x: 1046, y: 455 }, { x: 1046, y: 400 },
          { x: 1115, y: 372 }, { x: 1160, y: 372 }, { x: 1205, y: 372 }, { x: 1250, y: 372 },
          { x: 1338, y: 520 }, { x: 1338, y: 465 }, { x: 1338, y: 410 },
          { x: 1395, y: 492 }, { x: 1440, y: 492 }, { x: 1485, y: 492 },
          { x: 1540, y: 645 }, { x: 1580, y: 645 }
        ],

        shields: [{ x: 915, y: 645 }]
      },

      /* =====================================================================
       * SECRET STAGE 1-✦: ORBITAL DRIFT (Zero-G Outer Space Floating Level!)
       * Unlocked by climbing all 20 sky-to-space platforms during 1-3's Boulder Run!
       * =================================================================== */
      '1-S': {
        id: '1-S',
        nextLevelId: '1-4',
        name: '1-✦ ORBITAL DRIFT',
        musicTrack: 'space',
        stageId: 'night',
        isSpaceFloat: true
      },

      '1-8': {
        id: '1-8',
        nextLevelId: null,
        name: "1-8 KING DROP BEAR'S GUM",
        musicTrack: 'boss',
        stageId: 'bloodmoon',
        isFinalBoss: true
      }
    }
  };

  global.DBS = global.DBS || {};
  global.DBS.WORLD_1 = WORLD_1;
})(window);
