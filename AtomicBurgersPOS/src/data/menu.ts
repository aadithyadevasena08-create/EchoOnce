import { Category, Product } from '@/types/pos';

export const CATEGORIES: Category[] = [
  'All',
  'Veg Burgers',
  'Chicken Burgers',
  'Combos',
  'Sides',
  'Beverages',
];

const BURGER_MODIFIERS = [
  { id: 'extra-cheese', label: 'Extra Cheddar', priceDelta: 30 },
  { id: 'atomic-sauce', label: 'Atomic Sauce Dip', priceDelta: 20 },
  { id: 'jalapeno-kick', label: 'Pickled Jalapeños', priceDelta: 15 },
];

const SIDE_MODIFIERS = [
  { id: 'cheese-dip', label: 'Warm Cheese Dip', priceDelta: 25 },
  { id: 'atomic-dust', label: 'Atomic Spice Dust', priceDelta: 15 },
];

export const MENU_PRODUCTS: Product[] = [
  {
    id: 'atomic-classic-burger',
    name: 'Atomic Classic Burger',
    category: 'Veg Burgers',
    dietary: 'Veg',
    price: 149,
    description:
      'Crisp seasoned veggie patty topped with fresh lettuce, pickled onions & atomic secret sauce.',
    image: '/images/atomic_classic_burger.jpg',
    calories: '420 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'cheese-blast-burger',
    name: 'Cheese Blast Burger',
    category: 'Veg Burgers',
    dietary: 'Veg',
    price: 179,
    description:
      'Crispy herb-crust patty oozing molten mozzarella & cheddar cheese with jalapeño salsa.',
    image: '/images/cheese_blast_burger.jpg',
    calories: '530 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'veggie-crunch-burger',
    name: 'Veggie Crunch Burger',
    category: 'Veg Burgers',
    dietary: 'Veg',
    price: 139,
    description:
      'Golden spiced potato and sweet pea crunch patty with fresh sliced tomatoes and mint mayo.',
    image: '/images/veggie_crunch_burger.jpg',
    calories: '390 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'double-trouble-burger',
    name: 'Double Trouble Burger',
    category: 'Chicken Burgers',
    dietary: 'Non-Veg',
    price: 229,
    description:
      'Two flame-grilled chicken patties with melted American cheddar, relish, and garlic mayo.',
    image: '/images/double_trouble_burger.jpg',
    calories: '710 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'spicy-inferno-burger',
    name: 'Spicy Inferno Burger',
    category: 'Chicken Burgers',
    dietary: 'Non-Veg',
    price: 199,
    description:
      'Fiery ghost pepper glazed chicken patty, spicy jalapeño slaw, and atomic hot sauce.',
    image: '/images/spicy_inferno_burger.jpg',
    calories: '590 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'crispy-chicken-burger',
    name: 'Crispy Chicken Burger',
    category: 'Chicken Burgers',
    dietary: 'Non-Veg',
    price: 189,
    description:
      'Crunchy golden buttermilk fried chicken breast fillet with shredded iceberg and classic mayo.',
    image: '/images/crispy_chicken_burger.jpg',
    calories: '560 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'bbq-smokehouse-burger',
    name: 'BBQ Smokehouse Burger',
    category: 'Chicken Burgers',
    dietary: 'Non-Veg',
    price: 249,
    description:
      'Smoky hickory BBQ basted chicken patty, crispy onion rings, and sharp cheddar cheese.',
    image: '/images/bbq_smokehouse_burger.jpg',
    calories: '670 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'atomic-tower-burger',
    name: 'Atomic Tower Burger',
    category: 'Chicken Burgers',
    dietary: 'Non-Veg',
    price: 299,
    description:
      'Triple-stacked chicken fillets, hash brown topper, double cheese, and atomic burger sauce.',
    image: '/images/atomic_tower_burger.jpg',
    calories: '890 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'atomic-classic-combo',
    name: 'Atomic Classic Combo',
    category: 'Combos',
    dietary: 'Veg',
    price: 279,
    description:
      'Atomic Classic Burger served with salted French Fries and a refreshing Classic Coke.',
    image: '/images/atomic_classic_combo.jpg',
    calories: '650 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'double-trouble-meal',
    name: 'Double Trouble Meal',
    category: 'Combos',
    dietary: 'Non-Veg',
    price: 359,
    description:
      'Double Trouble Chicken Burger, Peri Peri Fries, and your choice of beverage.',
    image: '/images/double_trouble_meal.jpg',
    calories: '940 kcal',
    modifiers: BURGER_MODIFIERS,
  },
  {
    id: 'french-fries',
    name: 'French Fries',
    category: 'Sides',
    dietary: 'Veg',
    price: 89,
    description: 'Crispy golden potato fries lightly salted to perfection.',
    image: '/images/french_fries.jpg',
    calories: '310 kcal',
    modifiers: SIDE_MODIFIERS,
  },
  {
    id: 'peri-peri-fries',
    name: 'Peri Peri Fries',
    category: 'Sides',
    dietary: 'Veg',
    price: 109,
    description: 'Hot and zesty peri-peri seasoned crispy golden fries.',
    image: '/images/peri_peri_fries.jpg',
    calories: '330 kcal',
    modifiers: SIDE_MODIFIERS,
  },
  {
    id: 'onion-rings',
    name: 'Onion Rings',
    category: 'Sides',
    dietary: 'Veg',
    price: 99,
    description:
      'Battered thick-cut onion rings deep-fried until crunchy and golden.',
    image: '/images/onion_rings.jpg',
    calories: '280 kcal',
    modifiers: SIDE_MODIFIERS,
  },
  {
    id: 'classic-coke',
    name: 'Classic Coke',
    category: 'Beverages',
    dietary: 'Veg',
    price: 59,
    description: 'Chilled carbonated Coca-Cola served with ice cubes.',
    image: '/images/classic_coke.jpg',
    calories: '140 kcal',
  },
  {
    id: 'chocolate-shake',
    name: 'Chocolate Shake',
    category: 'Beverages',
    dietary: 'Veg',
    price: 119,
    description:
      'Rich and creamy thick Belgian chocolate milkshake topped with cocoa nibs.',
    image: '/images/chocolate_shake.jpg',
    calories: '380 kcal',
  },
];
