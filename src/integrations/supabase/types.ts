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
      ai_audit_findings: {
        Row: {
          confidence: number
          cost_usd: number
          created_at: string
          current: NonNullable<Json>
          feature_id: number | null
          id: string
          kind: Database["public"]["Enums"]["ai_audit_finding_kind"]
          proposed: NonNullable<Json>
          rationale: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          run_id: string
          severity: Database["public"]["Enums"]["ai_audit_severity"]
          sources: NonNullable<Json>
          status: Database["public"]["Enums"]["ai_audit_finding_status"]
          tokens_in: number
          tokens_out: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number
          cost_usd?: number
          created_at?: string
          current?: NonNullable<Json>
          feature_id?: number | null
          id?: string
          kind: Database["public"]["Enums"]["ai_audit_finding_kind"]
          proposed?: NonNullable<Json>
          rationale?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_id: string
          severity?: Database["public"]["Enums"]["ai_audit_severity"]
          sources?: NonNullable<Json>
          status?: Database["public"]["Enums"]["ai_audit_finding_status"]
          tokens_in?: number
          tokens_out?: number
          updated_at?: string
        }
        Update: {
          confidence?: number
          cost_usd?: number
          created_at?: string
          current?: NonNullable<Json>
          feature_id?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["ai_audit_finding_kind"]
          proposed?: NonNullable<Json>
          rationale?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_id?: string
          severity?: Database["public"]["Enums"]["ai_audit_severity"]
          sources?: NonNullable<Json>
          status?: Database["public"]["Enums"]["ai_audit_finding_status"]
          tokens_in?: number
          tokens_out?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_audit_findings_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ai_audit_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_audit_runs: {
        Row: {
          agent_progress: NonNullable<Json>
          budget_usd: number
          created_by: string | null
          finished_at: string | null
          heartbeat_at: string
          id: string
          model: string
          notes: string | null
          paused_at: string | null
          points_done: number
          points_total: number
          scope: string
          spent_usd: number
          started_at: string
          status: Database["public"]["Enums"]["ai_audit_run_status"]
          task_kind: string
          updated_at: string
          watchdog_state: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          agent_progress?: NonNullable<Json>
          budget_usd?: number
          created_by?: string | null
          finished_at?: string | null
          heartbeat_at?: string
          id?: string
          model?: string
          notes?: string | null
          paused_at?: string | null
          points_done?: number
          points_total?: number
          scope?: string
          spent_usd?: number
          started_at?: string
          status?: Database["public"]["Enums"]["ai_audit_run_status"]
          task_kind?: string
          updated_at?: string
          watchdog_state?: NonNullable<Json>
        }
        Update: {
          agent_progress?: NonNullable<Json>
          budget_usd?: number
          created_by?: string | null
          finished_at?: string | null
          heartbeat_at?: string
          id?: string
          model?: string
          notes?: string | null
          paused_at?: string | null
          points_done?: number
          points_total?: number
          scope?: string
          spent_usd?: number
          started_at?: string
          status?: Database["public"]["Enums"]["ai_audit_run_status"]
          task_kind?: string
          updated_at?: string
          watchdog_state?: NonNullable<Json>
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event: string
          id: string
          lang: string | null
          path: string | null
          payload: NonNullable<Json>
          session_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          id?: string
          lang?: string | null
          path?: string | null
          payload?: NonNullable<Json>
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          lang?: string | null
          path?: string | null
          payload?: NonNullable<Json>
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      archive_aliases: {
        Row: {
          alias: string
          alias_latin: string
          archive_id: string
          candidates: string
          id: number
          place_key: string | null
          source_url: string
          target_ru: string
          uezd_ru: string
        }
        ComputedFields: never
        Insert: {
          alias: string
          alias_latin?: string
          archive_id: string
          candidates?: string
          id?: never
          place_key?: string | null
          source_url?: string
          target_ru?: string
          uezd_ru?: string
        }
        Update: {
          alias?: string
          alias_latin?: string
          archive_id?: string
          candidates?: string
          id?: never
          place_key?: string | null
          source_url?: string
          target_ru?: string
          uezd_ru?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_aliases_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_aliases_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_candidates: {
        Row: {
          admin1: string
          archive_id: string
          class_code: string
          geoname_id: string
          id: number
          lat: number | null
          lon: number | null
          name: string
          place_key: string
          reviewed_at: string | null
          reviewed_by: string | null
          selected: boolean
          source_url: string
          status: string
        }
        ComputedFields: never
        Insert: {
          admin1?: string
          archive_id: string
          class_code?: string
          geoname_id?: string
          id?: never
          lat?: number | null
          lon?: number | null
          name?: string
          place_key: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selected?: boolean
          source_url?: string
          status?: string
        }
        Update: {
          admin1?: string
          archive_id?: string
          class_code?: string
          geoname_id?: string
          id?: never
          lat?: number | null
          lon?: number | null
          name?: string
          place_key?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selected?: boolean
          source_url?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_candidates_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_candidates_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_cases: {
        Row: {
          archive_id: string
          case_id: string
          case_no: string
          film_candidates: string
          fond: string
          id: number
          opis: string
          place_key: string
          record_key: string
        }
        ComputedFields: never
        Insert: {
          archive_id: string
          case_id?: string
          case_no?: string
          film_candidates?: string
          fond?: string
          id?: never
          opis?: string
          place_key: string
          record_key: string
        }
        Update: {
          archive_id?: string
          case_id?: string
          case_no?: string
          film_candidates?: string
          fond?: string
          id?: never
          opis?: string
          place_key?: string
          record_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_cases_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_cases_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_import_runs: {
        Row: {
          archive_id: string
          created_at: string
          created_by: string | null
          file_name: string
          id: string
          summary: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          archive_id: string
          created_at?: string
          created_by?: string | null
          file_name?: string
          id?: string
          summary?: NonNullable<Json>
        }
        Update: {
          archive_id?: string
          created_at?: string
          created_by?: string | null
          file_name?: string
          id?: string
          summary?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "archive_import_runs_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_inventories: {
        Row: {
          archive_id: string
          contents: string
          fond: string
          holding: string
          id: number
          inventory_dates: string
          inventory_size: number | null
          opis: string
          rows_found: number | null
          source_url: string
        }
        ComputedFields: never
        Insert: {
          archive_id: string
          contents?: string
          fond?: string
          holding?: string
          id?: never
          inventory_dates?: string
          inventory_size?: number | null
          opis?: string
          rows_found?: number | null
          source_url?: string
        }
        Update: {
          archive_id?: string
          contents?: string
          fond?: string
          holding?: string
          id?: never
          inventory_dates?: string
          inventory_size?: number | null
          opis?: string
          rows_found?: number | null
          source_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_inventories_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_issues: {
        Row: {
          archive_id: string
          comment: string
          field: string
          id: number
          place_key: string | null
          record_key: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_url: string
          status: string
          value: string
        }
        ComputedFields: never
        Insert: {
          archive_id: string
          comment?: string
          field?: string
          id?: never
          place_key?: string | null
          record_key?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string
          status?: string
          value?: string
        }
        Update: {
          archive_id?: string
          comment?: string
          field?: string
          id?: never
          place_key?: string | null
          record_key?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string
          status?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_issues_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_issues_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_leads: {
        Row: {
          archive_ref: string
          collection: string
          created_at: string
          description: string
          id: number
          package: string
          reason: string
          source_url: string
          years: string
        }
        ComputedFields: never
        Insert: {
          archive_ref?: string
          collection?: string
          created_at?: string
          description?: string
          id?: never
          package?: string
          reason?: string
          source_url?: string
          years?: string
        }
        Update: {
          archive_ref?: string
          collection?: string
          created_at?: string
          description?: string
          id?: never
          package?: string
          reason?: string
          source_url?: string
          years?: string
        }
        Relationships: []
      }
      archive_place_links: {
        Row: {
          created_at: string
          distance_km: number | null
          id: string
          note: string | null
          other_archive_id: string
          other_feature_id: number
          other_snapshot: NonNullable<Json>
          place_key: string
          reviewed_at: string | null
          reviewed_by: string | null
          score: number | null
          status: Database["public"]["Enums"]["archive_link_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distance_km?: number | null
          id?: string
          note?: string | null
          other_archive_id: string
          other_feature_id: number
          other_snapshot?: NonNullable<Json>
          place_key: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          score?: number | null
          status?: Database["public"]["Enums"]["archive_link_status"]
        }
        Update: {
          created_at?: string
          distance_km?: number | null
          id?: string
          note?: string | null
          other_archive_id?: string
          other_feature_id?: number
          other_snapshot?: NonNullable<Json>
          place_key?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          score?: number | null
          status?: Database["public"]["Enums"]["archive_link_status"]
        }
        Relationships: [
          {
            foreignKeyName: "archive_place_links_other_archive_id_fkey"
            columns: ["other_archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_place_links_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_places: {
        Row: {
          admin_note: string | null
          aliases: string
          archive_id: string
          archive_refs: string
          church_ru: string
          coord_reviewed_at: string | null
          coord_reviewed_by: string | null
          coord_verified: boolean
          country_code: string
          coverage: number | null
          created_at: string
          end_year: number | null
          geo_name: string
          geo_name_hy: string
          geo_name_ka: string
          geo_status: string
          geo_url: string
          geoname_id: string
          id: string
          lat: number | null
          lon: number | null
          manual_fields: string[]
          missing_years: string
          modern_hint: string
          place_id: string
          record_ids: string
          region_ru: string
          review_ids: string
          settlement_en: string
          settlement_ru: string
          source: NonNullable<Json>
          source_urls: string
          start_year: number | null
          uezd_ru: string
          undated_rows: number | null
          updated_at: string
          verified_lat: number | null
          verified_lon: number | null
          year_status: string
          years: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          aliases?: string
          archive_id: string
          archive_refs?: string
          church_ru?: string
          coord_reviewed_at?: string | null
          coord_reviewed_by?: string | null
          coord_verified?: boolean
          country_code?: string
          coverage?: number | null
          created_at?: string
          end_year?: number | null
          geo_name?: string
          geo_name_hy?: string
          geo_name_ka?: string
          geo_status?: string
          geo_url?: string
          geoname_id?: string
          id: string
          lat?: number | null
          lon?: number | null
          manual_fields?: string[]
          missing_years?: string
          modern_hint?: string
          place_id: string
          record_ids?: string
          region_ru?: string
          review_ids?: string
          settlement_en?: string
          settlement_ru?: string
          source?: NonNullable<Json>
          source_urls?: string
          start_year?: number | null
          uezd_ru?: string
          undated_rows?: number | null
          updated_at?: string
          verified_lat?: number | null
          verified_lon?: number | null
          year_status?: string
          years?: string
        }
        Update: {
          admin_note?: string | null
          aliases?: string
          archive_id?: string
          archive_refs?: string
          church_ru?: string
          coord_reviewed_at?: string | null
          coord_reviewed_by?: string | null
          coord_verified?: boolean
          country_code?: string
          coverage?: number | null
          created_at?: string
          end_year?: number | null
          geo_name?: string
          geo_name_hy?: string
          geo_name_ka?: string
          geo_status?: string
          geo_url?: string
          geoname_id?: string
          id?: string
          lat?: number | null
          lon?: number | null
          manual_fields?: string[]
          missing_years?: string
          modern_hint?: string
          place_id?: string
          record_ids?: string
          region_ru?: string
          review_ids?: string
          settlement_en?: string
          settlement_ru?: string
          source?: NonNullable<Json>
          source_urls?: string
          start_year?: number | null
          uezd_ru?: string
          undated_rows?: number | null
          updated_at?: string
          verified_lat?: number | null
          verified_lon?: number | null
          year_status?: string
          years?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_places_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_records: {
        Row: {
          additional_url: string
          aliases: string
          approved: boolean
          archive_id: string
          archive_ref: string
          area_ru: string
          case_no: string
          catalog_dates: string
          church_ru: string
          collection: string
          created_at: string
          dataset_version: string
          document_type: string
          end_year: number | null
          events: string
          folios: string
          fond: string
          id: string
          level: string
          notes: string
          opis: string
          package: string
          place_key: string | null
          review: string
          scope: string
          search_i18n: string
          search_text: string
          settlement_ru: string
          source: NonNullable<Json>
          source_type: string
          source_url: string
          start_year: number | null
          units: number | null
          updated_at: string
          year_set: number[]
          year_status: string
          years: string
        }
        ComputedFields: never
        Insert: {
          additional_url?: string
          aliases?: string
          approved?: boolean
          archive_id: string
          archive_ref?: string
          area_ru?: string
          case_no?: string
          catalog_dates?: string
          church_ru?: string
          collection?: string
          created_at?: string
          dataset_version?: string
          document_type?: string
          end_year?: number | null
          events?: string
          folios?: string
          fond?: string
          id: string
          level?: string
          notes?: string
          opis?: string
          package?: string
          place_key?: string | null
          review?: string
          scope?: string
          search_i18n?: string
          search_text?: string
          settlement_ru?: string
          source?: NonNullable<Json>
          source_type?: string
          source_url?: string
          start_year?: number | null
          units?: number | null
          updated_at?: string
          year_set?: number[]
          year_status?: string
          years?: string
        }
        Update: {
          additional_url?: string
          aliases?: string
          approved?: boolean
          archive_id?: string
          archive_ref?: string
          area_ru?: string
          case_no?: string
          catalog_dates?: string
          church_ru?: string
          collection?: string
          created_at?: string
          dataset_version?: string
          document_type?: string
          end_year?: number | null
          events?: string
          folios?: string
          fond?: string
          id?: string
          level?: string
          notes?: string
          opis?: string
          package?: string
          place_key?: string | null
          review?: string
          scope?: string
          search_i18n?: string
          search_text?: string
          settlement_ru?: string
          source?: NonNullable<Json>
          source_type?: string
          source_url?: string
          start_year?: number | null
          units?: number | null
          updated_at?: string
          year_set?: number[]
          year_status?: string
          years?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_records_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_records_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_registers: {
        Row: {
          archive_id: string
          archive_ref: string
          cases_raw: string
          end_year: number | null
          film_candidates: string
          fond: string
          id: string
          notes: string
          opis: string
          place_key: string
          record_id: string
          source_row: number | null
          source_url: string
          start_year: number | null
          year_status: string
          years: string
          years_raw: string
        }
        ComputedFields: never
        Insert: {
          archive_id: string
          archive_ref?: string
          cases_raw?: string
          end_year?: number | null
          film_candidates?: string
          fond?: string
          id: string
          notes?: string
          opis?: string
          place_key: string
          record_id: string
          source_row?: number | null
          source_url?: string
          start_year?: number | null
          year_status?: string
          years?: string
          years_raw?: string
        }
        Update: {
          archive_id?: string
          archive_ref?: string
          cases_raw?: string
          end_year?: number | null
          film_candidates?: string
          fond?: string
          id?: string
          notes?: string
          opis?: string
          place_key?: string
          record_id?: string
          source_row?: number | null
          source_url?: string
          start_year?: number | null
          year_status?: string
          years?: string
          years_raw?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_registers_archive_id_fkey"
            columns: ["archive_id"]
            isOneToOne: false
            referencedRelation: "archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archive_registers_place_key_fkey"
            columns: ["place_key"]
            isOneToOne: false
            referencedRelation: "archive_places"
            referencedColumns: ["id"]
          },
        ]
      }
      archive_text_i18n: {
        Row: {
          archive_ids: string[]
          en: string
          hy: string
          ka: string
          kind: string
          ru: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archive_ids?: string[]
          en?: string
          hy?: string
          ka?: string
          kind: string
          ru: string
          updated_at?: string
        }
        Update: {
          archive_ids?: string[]
          en?: string
          hy?: string
          ka?: string
          kind?: string
          ru?: string
          updated_at?: string
        }
        Relationships: []
      }
      archives: {
        Row: {
          created_at: string
          id: string
          name_en: string
          name_hy: string | null
          name_ka: string
          name_ru: string
          publication_status: Database["public"]["Enums"]["archive_publication_status"]
          short_en: string
          short_ru: string
          sort_order: number
          source_info: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name_en: string
          name_hy?: string | null
          name_ka: string
          name_ru: string
          publication_status?: Database["public"]["Enums"]["archive_publication_status"]
          short_en: string
          short_ru: string
          sort_order?: number
          source_info?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name_en?: string
          name_hy?: string | null
          name_ka?: string
          name_ru?: string
          publication_status?: Database["public"]["Enums"]["archive_publication_status"]
          short_en?: string
          short_ru?: string
          sort_order?: number
          source_info?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      coord_suggestions: {
        Row: {
          church_en: string
          church_ru: string
          created_at: string
          end_year: number | null
          id: string
          lat: number
          lon: number
          notes: string | null
          origin: string
          region_en: string
          region_ru: string
          reviewed_at: string | null
          reviewed_by: string | null
          settlement_en: string
          settlement_ru: string
          start_year: number | null
          status: Database["public"]["Enums"]["suggestion_status"]
          submitter_note: string | null
          uezd_en: string
          uezd_ru: string
          years: string
        }
        ComputedFields: never
        Insert: {
          church_en?: string
          church_ru?: string
          created_at?: string
          end_year?: number | null
          id?: string
          lat: number
          lon: number
          notes?: string | null
          origin?: string
          region_en?: string
          region_ru?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          settlement_en?: string
          settlement_ru?: string
          start_year?: number | null
          status?: Database["public"]["Enums"]["suggestion_status"]
          submitter_note?: string | null
          uezd_en?: string
          uezd_ru?: string
          years?: string
        }
        Update: {
          church_en?: string
          church_ru?: string
          created_at?: string
          end_year?: number | null
          id?: string
          lat?: number
          lon?: number
          notes?: string | null
          origin?: string
          region_en?: string
          region_ru?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          settlement_en?: string
          settlement_ru?: string
          start_year?: number | null
          status?: Database["public"]["Enums"]["suggestion_status"]
          submitter_note?: string | null
          uezd_en?: string
          uezd_ru?: string
          years?: string
        }
        Relationships: []
      }
      external_sources: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          feature_id: number | null
          id: string
          place_query: string | null
          provider: string
          record_nos: number[] | null
          requires_auth: boolean
          scope: string
          suggestion_id: string | null
          title: string
          uezd_en: string | null
          uezd_ru: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          feature_id?: number | null
          id?: string
          place_query?: string | null
          provider?: string
          record_nos?: number[] | null
          requires_auth?: boolean
          scope: string
          suggestion_id?: string | null
          title?: string
          uezd_en?: string | null
          uezd_ru?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          feature_id?: number | null
          id?: string
          place_query?: string | null
          provider?: string
          record_nos?: number[] | null
          requires_auth?: boolean
          scope?: string
          suggestion_id?: string | null
          title?: string
          uezd_en?: string | null
          uezd_ru?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      feature_override_history: {
        Row: {
          action: string | null
          changed_at: string
          changed_by: string | null
          data: Json | null
          feature_id: number | null
          id: string
          notes: string | null
          op: string
          override_id: string
          prev_action: string | null
          prev_data: Json | null
          prev_notes: string | null
          prev_published: boolean | null
          published: boolean | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          changed_at?: string
          changed_by?: string | null
          data?: Json | null
          feature_id?: number | null
          id?: string
          notes?: string | null
          op: string
          override_id: string
          prev_action?: string | null
          prev_data?: Json | null
          prev_notes?: string | null
          prev_published?: boolean | null
          published?: boolean | null
        }
        Update: {
          action?: string | null
          changed_at?: string
          changed_by?: string | null
          data?: Json | null
          feature_id?: number | null
          id?: string
          notes?: string | null
          op?: string
          override_id?: string
          prev_action?: string | null
          prev_data?: Json | null
          prev_notes?: string | null
          prev_published?: boolean | null
          published?: boolean | null
        }
        Relationships: []
      }
      feature_overrides: {
        Row: {
          action: string
          created_at: string
          created_by: string | null
          data: Json | null
          feature_id: number | null
          id: string
          notes: string | null
          published: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          created_by?: string | null
          data?: Json | null
          feature_id?: number | null
          id?: string
          notes?: string | null
          published?: boolean
          updated_at?: string
        }
        Update: {
          action?: string
          created_at?: string
          created_by?: string | null
          data?: Json | null
          feature_id?: number | null
          id?: string
          notes?: string | null
          published?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      guide_content: {
        Row: {
          content: string
          lang: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string
          lang: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: string
          lang?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      missing_years_suggestions: {
        Row: {
          created_at: string
          created_by: string | null
          current_missing: string
          feature_id: number | null
          id: string
          note: string | null
          proposed_missing: string
          reviewed_at: string | null
          reviewed_by: string | null
          settlement_snapshot: NonNullable<Json>
          status: Database["public"]["Enums"]["missing_years_suggestion_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          current_missing?: string
          feature_id?: number | null
          id?: string
          note?: string | null
          proposed_missing?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          settlement_snapshot?: NonNullable<Json>
          status?: Database["public"]["Enums"]["missing_years_suggestion_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          current_missing?: string
          feature_id?: number | null
          id?: string
          note?: string | null
          proposed_missing?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          settlement_snapshot?: NonNullable<Json>
          status?: Database["public"]["Enums"]["missing_years_suggestion_status"]
          updated_at?: string
        }
        Relationships: []
      }
      pdf_text_chunks: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          decade_end: number
          decade_start: number
          id: string
          page_from: number | null
          page_to: number | null
          source_name: string
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          decade_end: number
          decade_start: number
          id?: string
          page_from?: number | null
          page_to?: number | null
          source_name: string
          storage_path?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          decade_end?: number
          decade_start?: number
          id?: string
          page_from?: number | null
          page_to?: number | null
          source_name?: string
          storage_path?: string | null
        }
        Relationships: []
      }
      problem_report_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_status: Database["public"]["Enums"]["report_status"]
          note: string | null
          old_status: Database["public"]["Enums"]["report_status"] | null
          report_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_status: Database["public"]["Enums"]["report_status"]
          note?: string | null
          old_status?: Database["public"]["Enums"]["report_status"] | null
          report_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["report_status"]
          note?: string | null
          old_status?: Database["public"]["Enums"]["report_status"] | null
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_report_history_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "problem_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_reports: {
        Row: {
          admin_notes: string | null
          contact: string | null
          created_at: string
          id: string
          lang: string | null
          lat: number | null
          lon: number | null
          message: string
          page_url: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          user_agent: string | null
          zoom: number | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          contact?: string | null
          created_at?: string
          id?: string
          lang?: string | null
          lat?: number | null
          lon?: number | null
          message: string
          page_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          user_agent?: string | null
          zoom?: number | null
        }
        Update: {
          admin_notes?: string | null
          contact?: string | null
          created_at?: string
          id?: string
          lang?: string | null
          lat?: number | null
          lon?: number | null
          message?: string
          page_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          user_agent?: string | null
          zoom?: number | null
        }
        Relationships: []
      }
      tbilisi_coord_verifications: {
        Row: {
          church_id: number
          created_at: string
          created_by: string | null
          distance_m: number
          id: string
          model_confidence: number
          new_lat: number
          new_lon: number
          old_lat: number
          old_lon: number
          osm_candidates: NonNullable<Json>
          reasoning: string
          reviewed_at: string | null
          reviewed_by: string | null
          sources: NonNullable<Json>
          status: Database["public"]["Enums"]["tbilisi_coord_verif_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          church_id: number
          created_at?: string
          created_by?: string | null
          distance_m?: number
          id?: string
          model_confidence?: number
          new_lat: number
          new_lon: number
          old_lat: number
          old_lon: number
          osm_candidates?: NonNullable<Json>
          reasoning?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sources?: NonNullable<Json>
          status?: Database["public"]["Enums"]["tbilisi_coord_verif_status"]
          updated_at?: string
        }
        Update: {
          church_id?: number
          created_at?: string
          created_by?: string | null
          distance_m?: number
          id?: string
          model_confidence?: number
          new_lat?: number
          new_lon?: number
          old_lat?: number
          old_lon?: number
          osm_candidates?: NonNullable<Json>
          reasoning?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sources?: NonNullable<Json>
          status?: Database["public"]["Enums"]["tbilisi_coord_verif_status"]
          updated_at?: string
        }
        Relationships: []
      }
      uezd_corrections: {
        Row: {
          created_at: string
          created_by: string | null
          current_uezd: NonNullable<Json>
          feature_id: number | null
          id: string
          note: string | null
          proposed_uezd: NonNullable<Json>
          region_snapshot: NonNullable<Json>
          reviewed_at: string | null
          reviewed_by: string | null
          settlement_snapshot: NonNullable<Json>
          status: Database["public"]["Enums"]["uezd_correction_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          current_uezd?: NonNullable<Json>
          feature_id?: number | null
          id?: string
          note?: string | null
          proposed_uezd?: NonNullable<Json>
          region_snapshot?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          settlement_snapshot?: NonNullable<Json>
          status?: Database["public"]["Enums"]["uezd_correction_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          current_uezd?: NonNullable<Json>
          feature_id?: number | null
          id?: string
          note?: string | null
          proposed_uezd?: NonNullable<Json>
          region_snapshot?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          settlement_snapshot?: NonNullable<Json>
          status?: Database["public"]["Enums"]["uezd_correction_status"]
          updated_at?: string
        }
        Relationships: []
      }
      user_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token_hash?: string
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
        ComputedFields: never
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
      tbilisi_coord_verifications_public: {
        Row: {
          church_id: number | null
          created_at: string | null
          distance_m: number | null
          id: string | null
          model_confidence: number | null
          new_lat: number | null
          new_lon: number | null
          old_lat: number | null
          old_lon: number | null
          osm_candidates: Json | null
          reasoning: string | null
          sources: Json | null
          status:
            | Database["public"]["Enums"]["tbilisi_coord_verif_status"]
            | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          church_id?: number | null
          created_at?: string | null
          distance_m?: number | null
          id?: string | null
          model_confidence?: number | null
          new_lat?: number | null
          new_lon?: number | null
          old_lat?: number | null
          old_lon?: number | null
          osm_candidates?: Json | null
          reasoning?: string | null
          sources?: Json | null
          status?:
            | Database["public"]["Enums"]["tbilisi_coord_verif_status"]
            | null
          updated_at?: string | null
        }
        Update: {
          church_id?: number | null
          created_at?: string | null
          distance_m?: number | null
          id?: string | null
          model_confidence?: number | null
          new_lat?: number | null
          new_lon?: number | null
          old_lat?: number | null
          old_lon?: number | null
          osm_candidates?: Json | null
          reasoning?: string | null
          sources?: Json | null
          status?:
            | Database["public"]["Enums"]["tbilisi_coord_verif_status"]
            | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_invitation: { Args: { _token: string }; Returns: Json }
      archive_record_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          archive_id: string
          cases: number
          records: number
        }[]
      }
      has_min_role: {
        Args: {
          _min_role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      rollback_feature_override: {
        Args: { _history_id: string }
        Returns: string
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      ai_audit_finding_kind:
        | "settlement"
        | "uezd"
        | "church"
        | "years"
        | "missing_years"
        | "duplicate"
        | "other"
        | "geolocate"
      ai_audit_finding_status: "pending" | "approved" | "rejected" | "applied"
      ai_audit_run_status:
        | "running"
        | "paused"
        | "done"
        | "budget_exhausted"
        | "failed"
        | "cancelled"
      ai_audit_severity: "info" | "warn" | "error"
      app_role: "admin" | "user" | "editor" | "contributor"
      archive_link_status: "unmatched" | "suggested" | "verified" | "rejected"
      archive_publication_status:
        | "draft"
        | "under_review"
        | "published"
        | "archived"
      missing_years_suggestion_status: "pending" | "approved" | "rejected"
      report_status: "new" | "in_progress" | "resolved"
      suggestion_status: "pending" | "approved" | "rejected"
      tbilisi_coord_verif_status: "pending" | "approved" | "rejected"
      uezd_correction_status: "pending" | "approved" | "rejected"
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
      ai_audit_finding_kind: [
        "settlement",
        "uezd",
        "church",
        "years",
        "missing_years",
        "duplicate",
        "other",
        "geolocate",
      ],
      ai_audit_finding_status: ["pending", "approved", "rejected", "applied"],
      ai_audit_run_status: [
        "running",
        "paused",
        "done",
        "budget_exhausted",
        "failed",
        "cancelled",
      ],
      ai_audit_severity: ["info", "warn", "error"],
      app_role: ["admin", "user", "editor", "contributor"],
      archive_link_status: ["unmatched", "suggested", "verified", "rejected"],
      archive_publication_status: [
        "draft",
        "under_review",
        "published",
        "archived",
      ],
      missing_years_suggestion_status: ["pending", "approved", "rejected"],
      report_status: ["new", "in_progress", "resolved"],
      suggestion_status: ["pending", "approved", "rejected"],
      tbilisi_coord_verif_status: ["pending", "approved", "rejected"],
      uezd_correction_status: ["pending", "approved", "rejected"],
    },
  },
} as const
