/* UniBite Rescue — demo catalogue (fictional campus, stalls and products). */
(function () {
  'use strict';
  const UBR = (window.UBR = window.UBR || {});

  const CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'meals', label: 'Hot Canteen Meals' },
    { id: 'bakery', label: 'Bakery & Drinks' },
    { id: 'gear', label: 'Study Gear' },
  ];
  const CATEGORY_LABEL = { meals: 'Hot Canteen Meal', bakery: 'Bakery & Drinks', gear: 'Study Gear' };

  const LOCATIONS = {
    eng: { code: 'ENG-3', name: 'Engineering Canteen', building: 'Engineering Building 3, ground floor' },
    cca: { code: 'CC-A', name: 'Central Canteen', building: 'Building A, food hall' },
    sci: { code: 'SCI-2', name: 'Science Food Court', building: 'Science Building 2, level 1' },
    lib: { code: 'LIB-1', name: 'Library Café', building: 'Main Library, entrance hall' },
    art: { code: 'ART-4', name: 'Arts Bakery Corner', building: 'Faculty of Arts, Building 4' },
    su: { code: 'SU-G', name: 'Co-op Store', building: 'Student Union, ground floor' },
  };

  // price = original THB, rescue = rescue THB, wasteKg = estimated waste prevented per unit,
  // window = repeating pickup window (minutes): closes every `period` min, offset by `phase` from midnight.
  const PRODUCTS = [
    {
      id: 'kra-pao-rice', category: 'meals', name: 'Basil Chicken Rice + Fried Egg',
      price: 60, rescue: 30, stock: 7, loc: 'eng', stall: 'Stall 4 · Wok & Rice', wasteKg: 0.45,
      window: { period: 180, phase: 70 }, tags: ['Spicy', 'Halal'],
      short: 'Wok-tossed holy-basil chicken over jasmine rice, crispy-edged egg on top.',
      description: 'Minced chicken wok-fried with garlic, chilli and holy basil, served on fragrant jasmine rice with a crispy-edged fried egg. Cooked during the dinner rush and packed fresh at close.',
    },
    {
      id: 'green-curry', category: 'meals', name: 'Green Curry Chicken & Jasmine Rice',
      price: 70, rescue: 39, stock: 5, loc: 'cca', stall: 'Stall 2 · Curry House', wasteKg: 0.5,
      window: { period: 200, phase: 25 }, tags: ['Medium spicy', 'Contains coconut'],
      short: 'Creamy green curry with chicken, Thai eggplant and sweet basil.',
      description: 'Slow-simmered green curry with tender chicken, Thai eggplant and sweet basil in coconut milk. Comes with a separate portion of jasmine rice so nothing gets soggy.',
    },
    {
      id: 'pad-see-ew', category: 'meals', name: 'Wok-Fried Pad See Ew',
      price: 65, rescue: 32, stock: 6, loc: 'sci', stall: 'Noodle Bar', wasteKg: 0.4,
      window: { period: 150, phase: 40 }, tags: ['Contains soy', 'Egg'],
      short: 'Charred wide rice noodles, Chinese kale, egg and sweet soy.',
      description: 'Wide rice noodles seared in a hot wok with sweet soy, egg and crunchy Chinese kale. Smoky, glossy and generous — the last batch of the evening.',
    },
    {
      id: 'tom-yum-noodles', category: 'meals', name: 'Tom Yum Shrimp Noodle Bowl',
      price: 75, rescue: 35, stock: 4, loc: 'cca', stall: 'Stall 6 · Noodle Pot', wasteKg: 0.55,
      window: { period: 240, phase: 130 }, tags: ['Spicy', 'Shellfish'],
      short: 'Hot-and-sour broth, shrimp, mushrooms and thin rice noodles.',
      description: 'Hot-and-sour tom yum broth with shrimp, straw mushrooms, lemongrass and thin rice noodles. Broth and noodles are packed separately — just combine and enjoy.',
    },
    {
      id: 'veggie-fried-rice', category: 'meals', name: 'Garden Veggie Fried Rice',
      price: 55, rescue: 25, stock: 9, loc: 'eng', stall: 'Stall 1 · Green Plate', wasteKg: 0.4,
      window: { period: 180, phase: 110 }, tags: ['Vegan', 'No MSG'],
      short: 'Golden fried rice with peas, carrot, sweet corn and cherry tomatoes.',
      description: 'Golden wok-fried rice loaded with peas, carrot, sweet corn and cherry tomatoes, finished with spring onion. Fully plant-based.',
    },
    {
      id: 'rescue-box', category: 'meals', name: 'UniBite Mystery Rescue Box',
      price: 120, rescue: 49, stock: 3, loc: 'eng', stall: 'UniBite Counter', wasteKg: 0.85,
      window: { period: 120, phase: 15 }, tags: ['Chef’s pick', 'Meal + bakery'],
      short: 'The box from our story: rice main, fresh greens and a bakery treat.',
      description: 'Tonight’s best surplus in one sealed box: a rice main with fried egg, fresh greens and cherry tomatoes, plus a bakery item from the morning bake. Contents vary — it’s always a rescue.',
    },
    {
      id: 'butter-croissant-duo', category: 'bakery', name: 'Butter Croissant Duo',
      price: 70, rescue: 35, stock: 8, loc: 'art', stall: 'Arts Bakery Corner', wasteKg: 0.18,
      window: { period: 210, phase: 95 }, tags: ['Vegetarian', 'Baked this morning'],
      short: 'Two flaky, all-butter croissants from the morning bake.',
      description: 'Two flaky all-butter croissants laminated and baked on campus this morning. Warm them for two minutes in an oven or toaster and they’re as good as fresh.',
    },
    {
      id: 'pandan-custard-buns', category: 'bakery', name: 'Pandan Custard Buns ×3',
      price: 45, rescue: 22, stock: 10, loc: 'lib', stall: 'Library Café', wasteKg: 0.24,
      window: { period: 165, phase: 55 }, tags: ['Vegetarian', 'Contains egg'],
      short: 'Soft steamed buns filled with fragrant pandan custard.',
      description: 'Pillowy steamed buns filled with silky pandan-coconut custard. Three per pack — perfect with a late-night study session.',
    },
    {
      id: 'double-choc-muffins', category: 'bakery', name: 'Double-Choc Muffins ×2',
      price: 60, rescue: 29, stock: 6, loc: 'art', stall: 'Arts Bakery Corner', wasteKg: 0.2,
      window: { period: 210, phase: 150 }, tags: ['Vegetarian', 'Contains gluten'],
      short: 'Dark cocoa muffins studded with chocolate chips.',
      description: 'Rich dark-cocoa muffins loaded with chocolate chips, baked this morning. Two per pack.',
    },
    {
      id: 'thai-iced-tea', category: 'bakery', name: 'Thai Iced Tea (Large)',
      price: 45, rescue: 22, stock: 12, loc: 'lib', stall: 'Library Café', wasteKg: 0.45,
      window: { period: 135, phase: 20 }, tags: ['Contains dairy', 'Less-sweet option'],
      short: 'Strong brewed Thai tea over ice with a creamy milk float.',
      description: 'Strong-brewed Thai tea over ice with a creamy milk float, made from the café’s last brew of the day. Ask for less sweet at pickup.',
    },
    {
      id: 'orange-juice', category: 'bakery', name: 'Cold-Pressed Orange Juice ×2',
      price: 70, rescue: 35, stock: 7, loc: 'sci', stall: 'Juice Lab', wasteKg: 0.6,
      window: { period: 150, phase: 85 }, tags: ['Vegan', 'No added sugar'],
      short: 'Two 300 ml bottles of 100% cold-pressed orange juice.',
      description: 'Two 300 ml bottles of 100% cold-pressed orange juice, pressed today. Keep chilled and drink within 24 hours.',
    },
    {
      id: 'cold-brew-coffee', category: 'bakery', name: 'Cold Brew Coffee 350 ml',
      price: 60, rescue: 30, stock: 9, loc: 'lib', stall: 'Library Café', wasteKg: 0.35,
      window: { period: 165, phase: 140 }, tags: ['Vegan', 'High caffeine'],
      short: 'Smooth 18-hour cold brew from a locally roasted blend.',
      description: 'Smooth, chocolatey 18-hour cold brew made from a locally roasted blend. Best served over ice — a full exam-night dose.',
    },
    {
      id: 'dot-grid-notebooks', category: 'gear', name: 'Dot-Grid Notebook 3-Pack',
      price: 150, rescue: 75, stock: 14, loc: 'su', stall: 'Co-op Store', wasteKg: 0.36,
      window: { period: 240, phase: 200 }, tags: ['Misprinted cover', '80 gsm paper'],
      short: 'Three A5 dot-grid notebooks with slightly misprinted covers.',
      description: 'Three A5 spiral notebooks with 80 gsm dot-grid paper. The cover colours came out slightly off-spec, so the co-op is rescuing them from being pulped.',
    },
    {
      id: 'scientific-calculator', category: 'gear', name: 'Refurbished Scientific Calculator',
      price: 590, rescue: 290, stock: 4, loc: 'su', stall: 'Co-op Store', wasteKg: 0.15,
      window: { period: 240, phase: 60 }, tags: ['Tested & reset', '3-month warranty'],
      short: 'Returned-unopened and lab-tested 252-function calculator.',
      description: 'A 252-function scientific calculator from the co-op’s returns shelf. Tested, reset and fitted with a fresh battery — keeping e-waste out of landfill.',
    },
    {
      id: 'campus-tote', category: 'gear', name: 'Campus Canvas Tote (Surplus Print)',
      price: 250, rescue: 120, stock: 11, loc: 'su', stall: 'Co-op Store', wasteKg: 0.25,
      window: { period: 240, phase: 170 }, tags: ['Organic cotton', 'Surplus run'],
      short: 'Heavyweight organic-cotton tote from an over-printed run.',
      description: 'A heavyweight organic-cotton tote from an event print run that came out too large. Fits a laptop, two notebooks and tonight’s rescue box.',
    },
    {
      id: 'pastel-highlighters', category: 'gear', name: 'Pastel Highlighter Set ×5',
      price: 120, rescue: 59, stock: 15, loc: 'su', stall: 'Co-op Store', wasteKg: 0.1,
      window: { period: 240, phase: 120 }, tags: ['Chisel tip', 'Old packaging'],
      short: 'Five chisel-tip highlighters in last season’s packaging.',
      description: 'Five chisel-tip highlighters in soft pastel shades. Same ink, last season’s packaging — rescued instead of returned to the supplier.',
    },
  ];
  PRODUCTS.forEach((p) => {
    p.img = `assets/products/${p.id}.webp`;
    p.imgLarge = `assets/products/${p.id}@2x.webp`;
    p.location = LOCATIONS[p.loc];
  });

  // Campus pilot totals shown in the impact section (demo data, not real statistics).
  const IMPACT_BASE = { meals: 12480, thb: 418650, kg: 5216 };

  Object.assign(UBR, {
    CATEGORIES, CATEGORY_LABEL, LOCATIONS, PRODUCTS, IMPACT_BASE,
    productById: (id) => PRODUCTS.find((p) => p.id === id),
  });
})();
