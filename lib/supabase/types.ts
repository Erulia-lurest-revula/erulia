/**
 * Placeholder database types.
 *
 * Regenerated in Milestone B from the applied migration, e.g.
 *   supabase gen types typescript --project-id <id> > lib/supabase/types.ts
 *
 * The empty-but-structurally-valid shape below lets the Supabase clients be
 * typed as `SupabaseClient<Database>` today without pretending tables exist.
 */
export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
