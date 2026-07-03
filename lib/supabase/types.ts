/**
 * Database types for the Erulia Agent Ops schema (supabase/migrations/0001_init.sql).
 *
 * Hand-authored to match the migration so the Supabase clients are strongly
 * typed today. Once the human applies the migration (Gate B), regenerate the
 * canonical version to guarantee drift-free types:
 *
 *   npx supabase gen types typescript \
 *     --project-id <your-project-ref> --schema public > lib/supabase/types.ts
 *
 * Keep this file and the migration in lock-step.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      agents: {
        Row: {
          id: string;
          name: string;
          kind: string;
          group: Database["public"]["Enums"]["agent_group"];
          status: Database["public"]["Enums"]["agent_status"];
          model: Database["public"]["Enums"]["agent_model"];
          trigger: string | null;
          scope: Database["public"]["Enums"]["agent_scope"];
          last_run_at: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          kind: string;
          group: Database["public"]["Enums"]["agent_group"];
          status?: Database["public"]["Enums"]["agent_status"];
          model: Database["public"]["Enums"]["agent_model"];
          trigger?: string | null;
          scope?: Database["public"]["Enums"]["agent_scope"];
          last_run_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          kind?: string;
          group?: Database["public"]["Enums"]["agent_group"];
          status?: Database["public"]["Enums"]["agent_status"];
          model?: Database["public"]["Enums"]["agent_model"];
          trigger?: string | null;
          scope?: Database["public"]["Enums"]["agent_scope"];
          last_run_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      agent_runs: {
        Row: {
          id: string;
          agent_id: string;
          started_at: string;
          finished_at: string | null;
          status: string;
          summary: string | null;
          tokens_in: number | null;
          tokens_out: number | null;
          cost_usd: number | null;
          approved_by: string | null;
          approved_at: string | null;
        };
        Insert: {
          id?: string;
          agent_id: string;
          started_at?: string;
          finished_at?: string | null;
          status?: string;
          summary?: string | null;
          tokens_in?: number | null;
          tokens_out?: number | null;
          cost_usd?: number | null;
          approved_by?: string | null;
          approved_at?: string | null;
        };
        Update: {
          id?: string;
          agent_id?: string;
          started_at?: string;
          finished_at?: string | null;
          status?: string;
          summary?: string | null;
          tokens_in?: number | null;
          tokens_out?: number | null;
          cost_usd?: number | null;
          approved_by?: string | null;
          approved_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "agent_runs_agent_id_fkey";
            columns: ["agent_id"];
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      gates: {
        Row: {
          id: string;
          agent_id: string;
          kind: string;
          hard: boolean;
          summary: string;
          payload: Json;
          state: Database["public"]["Enums"]["gate_state"];
          created_at: string;
          resolved_at: string | null;
          resolved_by: string | null;
          resolution_note: string | null;
        };
        Insert: {
          id?: string;
          agent_id: string;
          kind: string;
          hard?: boolean;
          summary: string;
          payload?: Json;
          state?: Database["public"]["Enums"]["gate_state"];
          created_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          resolution_note?: string | null;
        };
        Update: {
          id?: string;
          agent_id?: string;
          kind?: string;
          hard?: boolean;
          summary?: string;
          payload?: Json;
          state?: Database["public"]["Enums"]["gate_state"];
          created_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          resolution_note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "gates_agent_id_fkey";
            columns: ["agent_id"];
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      briefings: {
        Row: {
          id: string;
          cycle_date: string;
          items: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          cycle_date: string;
          items?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          cycle_date?: string;
          items?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          agent_id: string;
          period: string;
          body: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          agent_id: string;
          period: string;
          body?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          agent_id?: string;
          period?: string;
          body?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_agent_id_fkey";
            columns: ["agent_id"];
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          id: string;
          agent_id: string;
          title: string;
          state: string;
          due_at: string | null;
          meta: Json;
        };
        Insert: {
          id?: string;
          agent_id: string;
          title: string;
          state?: string;
          due_at?: string | null;
          meta?: Json;
        };
        Update: {
          id?: string;
          agent_id?: string;
          title?: string;
          state?: string;
          due_at?: string | null;
          meta?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_agent_id_fkey";
            columns: ["agent_id"];
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
        ];
      };
      message_reads: {
        Row: {
          message_id: string;
          read_at: string;
        };
        Insert: {
          message_id: string;
          read_at?: string;
        };
        Update: {
          message_id?: string;
          read_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      agent_group: "core" | "marketing" | "product" | "knowledge";
      agent_model: "haiku" | "sonnet" | "opus";
      agent_scope: "read-only" | "draft" | "act";
      agent_status: "healthy" | "attention" | "idle" | "issue";
      gate_state:
        | "pending"
        | "approved"
        | "held"
        | "editing"
        | "expired"
        | "rejected"
        | "deferred";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
