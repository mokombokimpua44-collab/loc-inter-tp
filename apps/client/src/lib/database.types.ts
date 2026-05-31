export type ProfileRole = "client" | "loueur" | "admin";
/** Catégories catalogue / annonces (contrainte SQL tools.category) */
export type ToolCategory =
  | "btp"
  | "plomberie"
  | "nacelle_elevateur"
  | "terrassement"
  | "compactage"
  | "beton_mortier"
  | "energie_air"
  | "echafaudage"
  | "manutention"
  | "decoupe_percage"
  | "forage"
  | "aspiration_nettoyage"
  | "autre";
export type StockStatus = "available" | "limited" | "unavailable";
export type DateAvailStatus = "full" | "limited" | "none";
export type ReservationStatus =
  | "pending"
  | "deposit_paid"
  | "paid"
  | "cancelled"
  | "rejected"
  | "completed";

export type Agency = {
  id: string;
  tenant_id?: string;
  nom: string;
  adresse: string;
  lat: number;
  lng: number;
  zone_km: number;
  created_at?: string;
};

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: ProfileRole;
  agency_id: string | null;
  company_name?: string | null;
  subscription_status?: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  created_at?: string;
};

export type Tool = {
  id: string;
  tenant_id?: string;
  slug: string;
  title: string;
  description: string | null;
  category: ToolCategory;
  subcategory: string | null;
  price_per_day_cents: number;
  deposit_cents?: number;
  agence_id: string;
  owner_id: string | null;
  images: string[];
  specs: Record<string, string>;
  stock_status: StockStatus;
  /** Unités disponibles (catalogue) — complète `stock_status`. */
  stock_units?: number;
  /** Seuil d’alerte rupture — si `stock_units` &lt; `stock_minimum`. */
  stock_minimum?: number;
  is_published: boolean;
  location_city?: string | null;
  location_lat?: number | null;
  location_lng?: number | null;
  availability_start?: string | null;
  availability_end?: string | null;
  condition_grade?: string | null;
  eco_label?: boolean;
  created_at?: string;
  agencies?: Agency | null;
};

export type ToolDateAvailability = {
  tool_id: string;
  d: string;
  status: DateAvailStatus;
};

export type Quote = {
  id: string;
  tenant_id: string;
  reference: string;
  title?: string | null;
  client_name: string | null;
  status: "draft" | "sent" | "accepted" | "rejected" | "expired";
  amount_ttc_cents: number | null;
  metadata: Record<string, unknown>;
  share_token?: string | null;
  ai_payload?: Record<string, unknown>;
  created_at?: string;
};

export type Reservation = {
  id: string;
  tenant_id?: string;
  tool_id: string;
  client_id: string;
  agence_id: string;
  start_date: string;
  end_date: string;
  status: ReservationStatus;
  amount_ttc_cents: number;
  deposit_cents: number;
  balance_cents: number;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_customer_id: string | null;
  invoice_storage_path: string | null;
  created_at?: string;
  tools?: Tool | null;
};
