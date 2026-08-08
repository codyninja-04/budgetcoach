// Shared domain types for BudgetCoach. These mirror the database schema in
// supabase/migrations/001_initial_schema.sql. Keep them in sync when the schema
// changes.

export type ExpenseCategory =
  | 'food_hawker' | 'food_delivery' | 'food_restaurant' | 'food_groceries'
  | 'transport_mrt_bus' | 'transport_grab' | 'transport_petrol'
  | 'shopping_online' | 'shopping_retail'
  | 'entertainment' | 'subscriptions'
  | 'health_medical' | 'personal_care'
  | 'utilities' | 'rent' | 'insurance'
  | 'education' | 'investment_savings'
  | 'family_kids' | 'gifts_donations' | 'other';

export type Confidence = 'high' | 'medium' | 'low';

export type EmploymentStatus = 'employed' | 'student' | 'freelance' | 'unemployed';
export type LivingSituation = 'own_hdb' | 'renting' | 'with_parents' | 'dorm';

// The six spend groups we roll the fine grained categories up into for budgets
// and the dashboard. Budgets are set per group, not per category.
export type BudgetGroup =
  | 'food' | 'transport' | 'shopping' | 'entertainment' | 'utilities' | 'other';

export interface UserProfile {
  user_id: string;
  updated_at: string;
  display_name: string | null;
  monthly_income: number | null;
  budget_food: number | null;
  budget_transport: number | null;
  budget_shopping: number | null;
  budget_entertainment: number | null;
  budget_utilities: number | null;
  budget_other: number | null;
  monthly_savings_target: number | null;
  employment_status: EmploymentStatus | null;
  living_situation: LivingSituation | null;
  has_dependents: boolean;
  telegram_chat_id: string | null;
  daily_nudge_enabled: boolean;
  daily_nudge_time: string;
  weekly_report_day: string;
  onboarding_complete: boolean;
}

export interface Expense {
  id: string;
  user_id: string;
  created_at: string;
  expense_date: string;
  amount: number;
  description: string;
  merchant: string | null;
  category: ExpenseCategory;
  logged_via: 'chat' | 'manual' | 'csv_import';
  ai_extracted: boolean;
  ai_confidence: Confidence | null;
  expense_month: string;
  notes: string | null;
  is_recurring: boolean;
}

export interface ExtractedExpense {
  amount: number;
  description: string;
  category: ExpenseCategory;
  confidence: Confidence;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  extracted_expense?: ExtractedExpense;
}

export interface ChatSession {
  id: string;
  user_id: string;
  started_at: string;
  messages: ChatMessage[];
  message_count: number;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  created_at: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  monthly_contribution: number | null;
  is_achieved: boolean;
  notes: string | null;
}

export interface WeeklyReport {
  id: string;
  user_id: string;
  generated_at: string;
  week_start: string;
  week_end: string;
  total_spent: number;
  by_category: Record<string, number>;
  report_markdown: string;
  coaching_insights: string[];
  was_sent_telegram: boolean;
}

// A single category's metadata for labels, icons and budget grouping.
export interface CategoryMeta {
  label: string;
  emoji: string;
  group: BudgetGroup;
}

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  food_hawker: { label: 'Food (Hawker)', emoji: '🍜', group: 'food' },
  food_delivery: { label: 'Food Delivery', emoji: '📦', group: 'food' },
  food_restaurant: { label: 'Restaurant', emoji: '🍽️', group: 'food' },
  food_groceries: { label: 'Groceries', emoji: '🛒', group: 'food' },
  transport_mrt_bus: { label: 'MRT / Bus', emoji: '🚇', group: 'transport' },
  transport_grab: { label: 'Grab / Taxi', emoji: '🚕', group: 'transport' },
  transport_petrol: { label: 'Petrol', emoji: '⛽', group: 'transport' },
  shopping_online: { label: 'Online Shopping', emoji: '🛍️', group: 'shopping' },
  shopping_retail: { label: 'Retail', emoji: '🏬', group: 'shopping' },
  entertainment: { label: 'Entertainment', emoji: '🎬', group: 'entertainment' },
  subscriptions: { label: 'Subscriptions', emoji: '📺', group: 'entertainment' },
  health_medical: { label: 'Health / Medical', emoji: '💊', group: 'other' },
  personal_care: { label: 'Personal Care', emoji: '💇', group: 'other' },
  utilities: { label: 'Utilities', emoji: '💡', group: 'utilities' },
  rent: { label: 'Rent', emoji: '🏠', group: 'utilities' },
  insurance: { label: 'Insurance', emoji: '🛡️', group: 'utilities' },
  education: { label: 'Education', emoji: '📚', group: 'other' },
  investment_savings: { label: 'Investment / Savings', emoji: '📈', group: 'other' },
  family_kids: { label: 'Family / Kids', emoji: '👶', group: 'other' },
  gifts_donations: { label: 'Gifts / Donations', emoji: '🎁', group: 'other' },
  other: { label: 'Other', emoji: '💸', group: 'other' },
};

export const ALL_CATEGORIES = Object.keys(CATEGORY_META) as ExpenseCategory[];

// Ordered list of budget groups with the profile column that holds each budget.
export const BUDGET_GROUPS: {
  group: BudgetGroup;
  label: string;
  column: keyof UserProfile;
  color: string;
}[] = [
  { group: 'food', label: 'Food', column: 'budget_food', color: '#059669' },
  { group: 'transport', label: 'Transport', column: 'budget_transport', color: '#0EA5E9' },
  { group: 'shopping', label: 'Shopping', column: 'budget_shopping', color: '#8B5CF6' },
  { group: 'entertainment', label: 'Entertainment', column: 'budget_entertainment', color: '#F59E0B' },
  { group: 'utilities', label: 'Utilities & Home', column: 'budget_utilities', color: '#EF4444' },
  { group: 'other', label: 'Other', column: 'budget_other', color: '#6B7280' },
];

export function categoryLabel(category: string): string {
  return (CATEGORY_META[category as ExpenseCategory]?.label) ?? category;
}

export function categoryEmoji(category: string): string {
  return (CATEGORY_META[category as ExpenseCategory]?.emoji) ?? '💸';
}

export function groupForCategory(category: string): BudgetGroup {
  return (CATEGORY_META[category as ExpenseCategory]?.group) ?? 'other';
}
