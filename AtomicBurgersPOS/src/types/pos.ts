export type Category =
  | 'All'
  | 'Veg Burgers'
  | 'Chicken Burgers'
  | 'Combos'
  | 'Sides'
  | 'Beverages';

export type BrowseCategory = Exclude<Category, 'All'>;

export type DietaryType = 'Veg' | 'Non-Veg';

export type DiningMode = 'dine-in' | 'takeaway';

export type PaymentMethod = 'upi' | 'card' | 'cash';

export type AttemptOutcome = 'charged' | 'duplicate' | 'conflict' | 'failed';

export type SimulationMode = 'normal' | 'duplicate' | 'fail';

export interface ProductModifier {
  id: string;
  label: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  name: string;
  category: BrowseCategory;
  dietary: DietaryType;
  price: number;
  description: string;
  image: string | null;
  calories: string;
  modifiers?: ProductModifier[];
}

export interface CartItem {
  cartKey: string;
  product: Product;
  quantity: number;
  selectedModifiers: ProductModifier[];
  unitPrice: number;
}

export interface PaymentAttempt {
  attemptId: string;
  eventId: string;
  orderId: string;
  amountPaise: number;
  httpStatus: number;
  outcome: AttemptOutcome;
  diningMode: DiningMode;
  paymentMethod: PaymentMethod;
  receivedAt: string;
  note?: string;
}

export interface PosSettings {
  compactCards: boolean;
  reducedMotion: boolean;
}
