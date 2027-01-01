export type ProductCategory =
  | "polaroid-issues"
  | "letter-gifting"
  | "blind-drops"
  | "posters";

export type ArtVariant =
  | "midnight-highway"
  | "raw-cinema"
  | "red-darkroom"
  | "static-tv"
  | "monochrome-roof"
  | "letter-seal"
  | "blind-envelope"
  | "jazz-vinyl"
  | "concrete-sun"
  | "after-hours"
  | "polaroid-grid"
  | "neon-alley"
  | "desert-tape"
  | "analog-heart"
  | "city-blur";

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  unitNote: string;
}

export interface CategoryFolder {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at?: string;
}

export interface SubFolder {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  created_at?: string;
}

export type RawProductCategory =
  | "instant_film_polaroid"
  | "polaroid"
  | "poster"
  | "poster_a5"
  | "poster_a4"
  | "poster_a3"
  | "blind_drop";

export interface SaleRule {
  id: string;
  title: string;
  applies_to:
    | "polaroids_only"
    | "a4_only"
    | "a3_only"
    | "all_posters"
    | "all_items";
  discount_type: "percentage" | "freebie";
  discount_percent: number | null;
  freebie_text: string | null;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  rawCategory?: RawProductCategory;
  folderId?: string | null;
  subcategoryId?: string | null;
  art: ArtVariant;
  accentHex: string;
  imageUrl?: string; // Used when admin uploads a custom image
  badge?: string;
  editionLabel: string;
  stock: number;
  featured?: boolean;
  variants: ProductVariant[];
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  code: string;
  title: string;
  variantLabel: string;
  unitPrice: number;
  qty: number;
  art: ArtVariant;
  imageUrl?: string;
  accentHex: string;
  giftNote?: string;
  customMeta?: string;
}

export type OrderStatus = "CONFIRMED" | "PACKED" | "DISPATCHED";

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  city: string;
  state: string;
  pinCode: string;
  itemsSummary: string;
  itemCount: number;
  total: number;
  status: OrderStatus;
  paymentId: string;
  trackingCode?: string;
}

export interface UserSession {
  id?: string;
  name: string;
  email: string;
  memberId: string;
  provider: "google" | "guest";
  signedInAt: string;
}

export interface ProfileRecord {
  id: string;
  email: string;
  username: string;
  level: number;
  current_xp: number;
  rank: string;
  special_role?: "default" | "admin" | "council" | "architect";
  created_at: string;
}

export interface ExhaustedRelease {
  id: string;
  code: string;
  title: string;
  runLabel: string;
  retiredDate: string;
  art: ArtVariant;
}

export interface CustomFrame {
  id: string;
  src: string;
  caption: string;
  dateStamp: string;
  backNote: string;
  isSample?: boolean;
}
