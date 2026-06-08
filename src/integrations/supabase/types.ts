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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      equipamentos: {
        Row: {
          codigo_interno: string | null
          created_at: string
          created_by: string | null
          data_aquisicao: string | null
          fabricante: string | null
          id: string
          mac_address: string | null
          marca: string | null
          modelo: string
          numero_serie: string | null
          observacoes: string | null
          patrimonio: string | null
          status: Database["public"]["Enums"]["equipamento_status"]
          tipo: Database["public"]["Enums"]["equipamento_tipo"]
          updated_at: string
          valor: number | null
        }
        Insert: {
          codigo_interno?: string | null
          created_at?: string
          created_by?: string | null
          data_aquisicao?: string | null
          fabricante?: string | null
          id?: string
          mac_address?: string | null
          marca?: string | null
          modelo: string
          numero_serie?: string | null
          observacoes?: string | null
          patrimonio?: string | null
          status?: Database["public"]["Enums"]["equipamento_status"]
          tipo?: Database["public"]["Enums"]["equipamento_tipo"]
          updated_at?: string
          valor?: number | null
        }
        Update: {
          codigo_interno?: string | null
          created_at?: string
          created_by?: string | null
          data_aquisicao?: string | null
          fabricante?: string | null
          id?: string
          mac_address?: string | null
          marca?: string | null
          modelo?: string
          numero_serie?: string | null
          observacoes?: string | null
          patrimonio?: string | null
          status?: Database["public"]["Enums"]["equipamento_status"]
          tipo?: Database["public"]["Enums"]["equipamento_tipo"]
          updated_at?: string
          valor?: number | null
        }
        Relationships: []
      }
      movimentacoes: {
        Row: {
          created_at: string
          data: string
          equipamento_id: string | null
          fornecedor: string | null
          id: string
          nota_fiscal: string | null
          observacao: string | null
          quantidade: number
          responsavel_id: string | null
          tipo: Database["public"]["Enums"]["movimentacao_tipo"]
          valor_unitario: number | null
        }
        Insert: {
          created_at?: string
          data?: string
          equipamento_id?: string | null
          fornecedor?: string | null
          id?: string
          nota_fiscal?: string | null
          observacao?: string | null
          quantidade?: number
          responsavel_id?: string | null
          tipo: Database["public"]["Enums"]["movimentacao_tipo"]
          valor_unitario?: number | null
        }
        Update: {
          created_at?: string
          data?: string
          equipamento_id?: string | null
          fornecedor?: string | null
          id?: string
          nota_fiscal?: string | null
          observacao?: string | null
          quantidade?: number
          responsavel_id?: string | null
          tipo?: Database["public"]["Enums"]["movimentacao_tipo"]
          valor_unitario?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          nome: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          nome: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      equipamento_status:
        | "novo"
        | "usado"
        | "instalado"
        | "recolhido"
        | "defeituoso"
        | "em_manutencao"
        | "baixado"
      equipamento_tipo:
        | "roteador"
        | "onu"
        | "switch"
        | "access_point"
        | "repetidor"
        | "cabo"
        | "fonte"
        | "conversor"
        | "antena"
        | "outro"
      movimentacao_tipo:
        | "entrada"
        | "saida"
        | "ajuste"
        | "instalacao"
        | "recolhimento"
        | "manutencao"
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
      equipamento_status: [
        "novo",
        "usado",
        "instalado",
        "recolhido",
        "defeituoso",
        "em_manutencao",
        "baixado",
      ],
      equipamento_tipo: [
        "roteador",
        "onu",
        "switch",
        "access_point",
        "repetidor",
        "cabo",
        "fonte",
        "conversor",
        "antena",
        "outro",
      ],
      movimentacao_tipo: [
        "entrada",
        "saida",
        "ajuste",
        "instalacao",
        "recolhimento",
        "manutencao",
      ],
    },
  },
} as const
