export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      answers: {
        Row: {
          answer: string
          created_at: string | null
          document_id: number | null
          id: number
          question_id: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          answer: string
          created_at?: string | null
          document_id?: number | null
          id?: never
          question_id?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string | null
          document_id?: number | null
          id?: never
          question_id?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          file_url: string | null
          filename: string | null
          id: number
          uploaded_at: string | null
          user_id: string | null
        }
        Insert: {
          file_url?: string | null
          filename?: string | null
          id?: never
          uploaded_at?: string | null
          user_id?: string | null
        }
        Update: {
          file_url?: string | null
          filename?: string | null
          id?: never
          uploaded_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      final_documents: {
        Row: {
          created_at: string
          document_id: number
          final_pdf_url: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          document_id: number
          final_pdf_url: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          document_id?: number
          final_pdf_url?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plan_definitions: {
        Row: {
          description: string | null
          duration_days: number | null
          id: string
          plan_name: string
          price_usd: number
          rfp_daily_limit: number | null
          updated_at: string | null
        }
        Insert: {
          description?: string | null
          duration_days?: number | null
          id?: string
          plan_name: string
          price_usd: number
          rfp_daily_limit?: number | null
          updated_at?: string | null
        }
        Update: {
          description?: string | null
          duration_days?: number | null
          id?: string
          plan_name?: string
          price_usd?: number
          rfp_daily_limit?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      preanswer_context: {
        Row: {
          context_text: string
          created_at: string
          document_id: number
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          context_text?: string
          created_at?: string
          document_id: number
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          context_text?: string
          created_at?: string
          document_id?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          context: string | null
          document_id: number | null
          hash: string | null
          id: number
          question: string | null
          section: string | null
          user_id: string | null
        }
        Insert: {
          context?: string | null
          document_id?: number | null
          hash?: string | null
          id?: never
          question?: string | null
          section?: string | null
          user_id?: string | null
        }
        Update: {
          context?: string | null
          document_id?: number | null
          hash?: string | null
          id?: never
          question?: string | null
          section?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          plan_name: string
          rfp_limit: number
          rfp_used_today: number
          start_date: string
          status: string
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          plan_name: string
          rfp_limit?: number
          rfp_used_today?: number
          start_date?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          plan_name?: string
          rfp_limit?: number
          rfp_used_today?: number
          start_date?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          plan_name: string
          status: string
          stripe_customer_id: string | null
          stripe_payment_intent: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          plan_name: string
          status?: string
          stripe_customer_id?: string | null
          stripe_payment_intent?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          plan_name?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_payment_intent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avg_rate: string | null
          certifications: string[] | null
          clients_served: string[] | null
          company_name: string | null
          contact_name: string | null
          cost_model: string | null
          created_at: string | null
          data_retention_policy: string | null
          developers: number | null
          email: string | null
          founded_year: number | null
          head_office_address: string | null
          id: string
          industry: string | null
          infrastructure: string | null
          negotiable: boolean | null
          other_locations: string[] | null
          payment_terms: string | null
          phone: string | null
          platforms_supported: string[] | null
          project_managers: number | null
          projects: Json | null
          qa: number | null
          qa_practices: string[] | null
          security_policies: string | null
          technologies: string[] | null
          tools: string[] | null
          total_employees: number | null
          updated_at: string | null
          user_id: string | null
          website: string | null
          years_experience: number | null
        }
        Insert: {
          avg_rate?: string | null
          certifications?: string[] | null
          clients_served?: string[] | null
          company_name?: string | null
          contact_name?: string | null
          cost_model?: string | null
          created_at?: string | null
          data_retention_policy?: string | null
          developers?: number | null
          email?: string | null
          founded_year?: number | null
          head_office_address?: string | null
          id?: string
          industry?: string | null
          infrastructure?: string | null
          negotiable?: boolean | null
          other_locations?: string[] | null
          payment_terms?: string | null
          phone?: string | null
          platforms_supported?: string[] | null
          project_managers?: number | null
          projects?: Json | null
          qa?: number | null
          qa_practices?: string[] | null
          security_policies?: string | null
          technologies?: string[] | null
          tools?: string[] | null
          total_employees?: number | null
          updated_at?: string | null
          user_id?: string | null
          website?: string | null
          years_experience?: number | null
        }
        Update: {
          avg_rate?: string | null
          certifications?: string[] | null
          clients_served?: string[] | null
          company_name?: string | null
          contact_name?: string | null
          cost_model?: string | null
          created_at?: string | null
          data_retention_policy?: string | null
          developers?: number | null
          email?: string | null
          founded_year?: number | null
          head_office_address?: string | null
          id?: string
          industry?: string | null
          infrastructure?: string | null
          negotiable?: boolean | null
          other_locations?: string[] | null
          payment_terms?: string | null
          phone?: string | null
          platforms_supported?: string[] | null
          project_managers?: number | null
          projects?: Json | null
          qa?: number | null
          qa_practices?: string[] | null
          security_policies?: string | null
          technologies?: string[] | null
          tools?: string[] | null
          total_employees?: number | null
          updated_at?: string | null
          user_id?: string | null
          website?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          email: string | null
          id: string
          name: string | null
        }
        Insert: {
          email?: string | null
          id?: string
          name?: string | null
        }
        Update: {
          email?: string | null
          id?: string
          name?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_intermediate_data: {
        Args: { document_id_param: number }
        Returns: boolean
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_user_active_subscription: {
        Args: { user_id: string }
        Returns: {
          end_date: string
          id: string
          is_expired: boolean
          plan_name: string
          rfp_limit: number
          rfp_used_today: number
          start_date: string
          status: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_rfp_usage: {
        Args: { user_id_param: string }
        Returns: boolean
      }
      inr_to_usd_cents: {
        Args: { inr_amount: number }
        Returns: number
      }
      is_subscription_expired: {
        Args: { subscription_end_date: string }
        Returns: boolean
      }
      usd_cents_to_inr: {
        Args: { usd_cents: number }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
