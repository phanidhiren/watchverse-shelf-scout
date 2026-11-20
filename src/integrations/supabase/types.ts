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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      entries: {
        Row: {
          backdrop_url: string | null
          category: string
          created_at: string
          disliked_tags: string[]
          disliked_text: string | null
          episode: number | null
          external_id: string | null
          favourite_characters: Json
          finished_at: string | null
          format: string | null
          genres: string[]
          hidden_from_friends: boolean
          id: string
          imdb_checked_at: string | null
          imdb_rating: number | null
          liked_tags: string[]
          liked_text: string | null
          original_language: string | null
          platform: string | null
          poster_url: string | null
          rating: number | null
          rewatch_count: number
          runtime_minutes: number | null
          season: number | null
          source: string
          spoiler_notes: string | null
          started_at: string | null
          status: string
          sub_ratings: Json
          tags: string[]
          title: string
          total_episodes: number | null
          updated_at: string
          user_id: string
          watched_in: string | null
          year: number | null
        }
        Insert: {
          backdrop_url?: string | null
          category?: string
          created_at?: string
          disliked_tags?: string[]
          disliked_text?: string | null
          episode?: number | null
          external_id?: string | null
          favourite_characters?: Json
          finished_at?: string | null
          format?: string | null
          genres?: string[]
          hidden_from_friends?: boolean
          id?: string
          imdb_checked_at?: string | null
          imdb_rating?: number | null
          liked_tags?: string[]
          liked_text?: string | null
          original_language?: string | null
          platform?: string | null
          poster_url?: string | null
          rating?: number | null
          rewatch_count?: number
          runtime_minutes?: number | null
          season?: number | null
          source?: string
          spoiler_notes?: string | null
          started_at?: string | null
          status?: string
          sub_ratings?: Json
          tags?: string[]
          title: string
          total_episodes?: number | null
          updated_at?: string
          user_id?: string
          watched_in?: string | null
          year?: number | null
        }
        Update: {
          backdrop_url?: string | null
          category?: string
          created_at?: string
          disliked_tags?: string[]
          disliked_text?: string | null
          episode?: number | null
          external_id?: string | null
          favourite_characters?: Json
          finished_at?: string | null
          format?: string | null
          genres?: string[]
          hidden_from_friends?: boolean
          id?: string
          imdb_checked_at?: string | null
          imdb_rating?: number | null
          liked_tags?: string[]
          liked_text?: string | null
          original_language?: string | null
          platform?: string | null
          poster_url?: string | null
          rating?: number | null
          rewatch_count?: number
          runtime_minutes?: number | null
          season?: number | null
          source?: string
          spoiler_notes?: string | null
          started_at?: string | null
          status?: string
          sub_ratings?: Json
          tags?: string[]
          title?: string
          total_episodes?: number | null
          updated_at?: string
          user_id?: string
          watched_in?: string | null
          year?: number | null
        }
        Relationships: []
      }
      friendships: {
        Row: {
          addressee: string
          created_at: string
          id: string
          requester: string
          responded_at: string | null
          status: string
        }
        Insert: {
          addressee: string
          created_at?: string
          id?: string
          requester: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          addressee?: string
          created_at?: string
          id?: string
          requester?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: []
      }
      invite_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          id: string
          revoked: boolean
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          revoked?: boolean
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          revoked?: boolean
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          consent_at: string | null
          created_at: string
          display_name: string | null
          id: string
          prefs: Json
          updated_at: string
          username: string | null
          visibility: string
        }
        Insert: {
          avatar_url?: string | null
          consent_at?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          prefs?: Json
          updated_at?: string
          username?: string | null
          visibility?: string
        }
        Update: {
          avatar_url?: string | null
          consent_at?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          prefs?: Json
          updated_at?: string
          username?: string | null
          visibility?: string
        }
        Relationships: []
      }
      suggestion_feedback: {
        Row: {
          created_at: string
          external_id: string
          genres: string[]
          id: string
          kind: string
          title: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          external_id: string
          genres?: string[]
          id?: string
          kind?: string
          title?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          external_id?: string
          genres?: string[]
          id?: string
          kind?: string
          title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_users: {
        Args: never
        Returns: {
          display_name: string
          email: string
          entry_count: number
          id: string
          joined_at: string
          last_sign_in_at: string
          role: string
          username: string
        }[]
      }
      are_friends: { Args: { _a: string; _b: string }; Returns: boolean }
      check_invite: { Args: { _code: string }; Returns: boolean }
      owner_create_invite: { Args: Record<PropertyKey, never>; Returns: string }
      find_member: {
        Args: { _q: string }
        Returns: {
          display_name: string
          id: string
          username: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_friend_people: {
        Args: never
        Returns: {
          display_name: string
          id: string
          username: string
          visibility: string
        }[]
      }
      redeem_invite: { Args: { _code: string }; Returns: string }
    }
    Enums: {
      app_role: "owner" | "member"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["owner", "member"],
    },
  },
} as const
