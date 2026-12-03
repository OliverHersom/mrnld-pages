/* Project case studies — content taken from the Figma "MA-Website" board.
   Image paths are relative to assets/img/ without extension.
   `aspect` is width / height of the source image (used by the mesh grid layout).
   `story` (challenge / solution / result) drives the v03 case modal; DRAFT copy written from
   the existing texts — replace with the final wording. */

window.PROJECTS = [
  {
    id: "egym",
    index: "01",
    client: "EGYM",
    title: "Smart Strength Machines",
    tagline: "A new digital gym experience.",
    year: "2018 – 2019",
    role: "Project Lead & Senior Designer",
    studio: "Phoenix Design",
    scope: ["Pitch Presentation", "Research", "Ideation", "Client Workshops", "Strategy", "Conception", "CMF", "Presentation", "Client Consulting"],
    awards: [],
    hero: { src: "egym/03-hero-press", alt: "Athlete training on an EGYM smart strength machine with its touchscreen beside her" },
    story: {
      challenge: [
        "EGYM specialises in digital and smart fitness solutions that make gym workouts more effective and enjoyable.",
        "On conventional machines, members set seats, levers and weights by hand — and many never know whether they train correctly. EGYM wanted a new generation of smart strength machines that adapt to each user and guide every exercise."
      ],
      solution: [
        "We developed a machine that recognises each member and sets itself up automatically, part of an ecosystem of smart equipment and a mobile app that tracks progress and provides training plans."
      ],
      result: [
        "A digital gym experience in which machine, app and coach work together: an individualised workout without manual set-up for members, and a connected system for gym operators."
      ]
    },
    intro: [
      "EGYM is a company that specialises in digital and smart fitness solutions, focusing on making gym workouts more effective and enjoyable. Their offerings include smart gym equipment that automatically adjusts to each user’s personal fitness level and goals, providing an individualised workout experience.",
      "EGYM’s technology integrates with a mobile app that tracks progress, offers training plans and provides feedback to help users achieve their fitness goals. Through a comprehensive ecosystem of smart equipment and digital services, EGYM enhances the fitness experience for both individuals and gym operators."
    ],
    features: [
      {
        label: "Interaction",
        text: "The entire interaction is activated and controlled by a bracelet with an RFID chip. A brief, simple touch on the screen, and the machine customises itself to you and your training settings.",
        image: { src: "egym/01-hero-touch", alt: "Wrist with RFID bracelet tapping the machine’s screen" }
      },
      {
        label: "Training",
        text: "The device uses an electric motor instead of weights, allowing for precise adjustments to the user’s needs. Guided by the user interface, it ensures the correct execution of the exercises.",
        image: { src: "egym/02-machine-rear", alt: "Smart strength machine in use, seen from behind" }
      }
    ],
    gallery: [
      { src: "egym/04-coach", alt: "Coach guiding two members at EGYM machines", span: "wide" },
      { src: "egym/05-gui", alt: "Training programme selection screen", span: "half" },
      { src: "egym/06-detail-a", alt: "Member reading the machine display", span: "quarter" },
      { src: "egym/07-detail-b", alt: "Member choosing a training mode on screen", span: "quarter" }
    ],
    tiles: [
      { src: "egym/03-hero-press", aspect: 1.33 },
      { src: "egym/01-hero-touch", aspect: 1.33 },
      { src: "egym/02-machine-rear", aspect: 1.13 },
      { src: "egym/04-coach", aspect: 1.55 },
      { src: "egym/05-gui", aspect: 1.39 },
      { src: "egym/06-detail-a", aspect: 1.04 }
    ]
  },
  {
    id: "urbanite",
    index: "02",
    client: "Sennheiser",
    title: "Urbanite",
    tagline: "Beat the beatsbydre!",
    year: "2015",
    role: "Intermediate Designer",
    studio: "Designaffairs (now Accenture Song)",
    scope: ["Competitor & Trend Research", "Ideation", "Story Telling", "Detailing"],
    awards: ["iF Gold Award 2015", "Red Dot Design Award 2015"],
    hero: { src: "urbanite/02-hero-product", alt: "Sennheiser Urbanite headphones lying on a weathered concrete ledge" },
    story: {
      challenge: [
        "Urban headphones were dominated by bold, bass-driven lifestyle brands. Sennheiser wanted a product that young city dwellers would wear as a statement — without giving up the brand’s acoustic credibility."
      ],
      solution: [
        "Based on competitor and trend research, we developed a compact, foldable headphone with deep, club-level bass and a story rooted in the street."
      ],
      result: [
        "Urbanite brought Sennheiser into urban lifestyle audio and received the iF Gold Award and the Red Dot Design Award in 2015."
      ]
    },
    intro: [
      "Sennheiser URBANITE delivers deep, club-level bass in a compact urban design."
    ],
    features: [
      {
        label: "Built for the street",
        text: "Stainless-steel hinges and aluminium sliders make it durable and foldable, ready for everyday street use.",
        image: { src: "urbanite/03-macro-hand", alt: "Close-up of a hand holding the headphone cable" }
      }
    ],
    gallery: [
      { src: "urbanite/01-lifestyle-wide", alt: "Cyclist wearing Urbanite headphones passing a graffiti wall", span: "wide" },
      { src: "urbanite/06-closeup", alt: "Portrait of a woman wearing Urbanite headphones against a graffiti wall", span: "half" },
      { src: "urbanite/05-lean-back", alt: "Woman leaning against a wall next to her bike", span: "half" },
      { src: "urbanite/04-detail-small", alt: "Campaign posters on a construction hoarding", span: "wide" }
    ],
    tiles: [
      { src: "urbanite/02-hero-product", aspect: 1.79 },
      { src: "urbanite/06-closeup", aspect: 1 },
      { src: "urbanite/01-lifestyle-wide", aspect: 1.79 },
      { src: "urbanite/03-macro-hand", aspect: 0.96 },
      { src: "urbanite/05-lean-back", aspect: 0.96 },
      { src: "urbanite/04-detail-small", aspect: 1.79 }
    ]
  },
  {
    id: "qbo",
    index: "03",
    client: "Qbo",
    title: "You-rista",
    tagline: "Creating your personal coffee experience.",
    year: "2013",
    role: "Intermediate Designer",
    studio: "Designaffairs (now Accenture Song)",
    client2: "Tchibo",
    scope: ["Ideation", "Concept Development of coffee machine and accessories", "CMF", "Implementation"],
    awards: [],
    hero: { src: "qbo/01-shop", alt: "Qbo coffee machine with a latte macchiato and coloured coffee cubes" },
    story: {
      challenge: [
        "With Qbo, Tchibo set out to launch a new coffee system that lets everyone create their personal coffee at home. In a crowded capsule market, the machine needed a distinct identity that expresses the idea of personalisation."
      ],
      solution: [
        "The design of the Qbo coffee machine is inspired by the patented cube shape of the coffee capsule — and carried through the machine and its accessories."
      ],
      result: [
        "A coherent coffee system — machine, cubes, milk frother and app — in one design language, offered in several colours."
      ]
    },
    intro: [
      "The design of the Qbo coffee machine is inspired by the patented cube shape of the coffee capsule."
    ],
    features: [
      {
        label: "PressBrew™",
        text: "Thanks to the innovative Qbo PressBrew™ brewing pressure process, the Qbo cubes are compressed during brewing — just like in a portafilter machine, where a barista expertly tamps the coffee before extraction.",
        image: { src: "qbo/02-system", alt: "Qbo machine with milk frother, smartphone and coffee cubes" }
      },
      {
        label: "Qbo App",
        text: "With your Qbo App you can easily customise your favourite coffee. Create drinks to your taste, save them to the machine, start preparation remotely, or schedule your coffee for the moment you wake up.",
        image: { src: "qbo/03-machine", alt: "Hand holding a phone with the Qbo app in front of the machine" }
      }
    ],
    gallery: [
      { src: "qbo/04-machine-b", alt: "Qbo machines in black, grey and red", span: "wide" }
    ],
    // v03 only: plays once in the Result chapter, above the gallery (assets/video/<src>.mp4)
    video: { src: "qbo-teaser-drop", alt: "Qbo teaser: a coffee cube drops into the machine", aspect: "1280 / 768" },
    tiles: [
      { src: "qbo/01-shop", aspect: 1.67 },
      { src: "qbo/03-machine", aspect: 1.67 },
      { src: "qbo/02-system", aspect: 1.67 },
      { src: "qbo/04-machine-b", aspect: 1.67 }
    ]
  },
  {
    id: "huawei",
    index: "04",
    client: "Huawei",
    title: "Advanced Industrial Design",
    tagline: "Research & development for consumer electronics.",
    year: "2020 – 2023",
    role: "Advanced Industrial Design, R&D",
    studio: "Huawei",
    scope: ["Early concept development", "Exploration of technical possibilities", "Validation of new design approaches"],
    awards: [],
    hero: { src: "huawei/05-matepad-edge-6", alt: "Huawei tablet and detachable keyboard in a dark studio" },
    story: {
      challenge: [
        "From 2020 to 2023 I worked in Research & Development on Advanced Industrial Design projects for consumer electronics.",
        "New product generations need ideas long before serial development starts: the task was to explore technical possibilities early and to validate new design approaches."
      ],
      solution: [
        "The focus was on early concept development and the systematic exploration of different solution paths."
      ],
      result: [
        "These solution paths formed the foundation for subsequent product generations, inspiring products such as the Huawei MateView and the MateBook Fold. The final product design was completed by the product teams during serial development."
      ]
    },
    intro: [
      "From 2020 to 2023 I worked in Research & Development on Advanced Industrial Design projects for consumer electronics.",
      "The focus was on early concept development, systematic exploration of technical possibilities and validation of new design approaches. During this phase, different solution paths were explored that later formed the foundation for subsequent product generations."
    ],
    features: [
      {
        label: "Huawei MateView",
        meta: "2021 · Released 2021",
        text: "I worked on possible solution paths in R&D that inspired product development. The final product design was completed by the product team during the serial development phase.",
        image: { src: "huawei/06-mateview", alt: "Huawei MateView monitor on a desk in a bright studio" }
      },
      {
        label: "Huawei MateBook Fold",
        meta: "2023 · Released 2025",
        text: "I worked on possible solution paths in R&D that inspired product development. The final product design was completed by the product team during the serial development phase.",
        image: { src: "huawei/01-matebook-fold", alt: "Huawei MateBook Fold open on a warm beige background" }
      }
    ],
    gallery: [
      { src: "huawei/04-screenshot", alt: "Tablet with stylus next to a laptop", span: "wide" },
      { src: "huawei/03-matepad-edge-3", alt: "Tablet rear with glowing light", span: "half" },
      { src: "huawei/02-matepad-edge", alt: "Tablet with keyboard cover in a dark scene", span: "half" }
    ],
    tiles: [
      { src: "huawei/05-matepad-edge-6", aspect: 1.78 },
      { src: "huawei/01-matebook-fold", aspect: 1.78 },
      { src: "huawei/06-mateview", aspect: 1.5 },
      { src: "huawei/03-matepad-edge-3", aspect: 1.78 },
      { src: "huawei/04-screenshot", aspect: 1.74 },
      { src: "huawei/02-matepad-edge", aspect: 2.44 }
    ]
  }
];
