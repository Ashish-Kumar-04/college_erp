
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "academic_years": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"end_date": string,"id": string,"is_current": boolean,"name": string,"school_id": string,"start_date": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date": string,"id"?: string,"is_current"?: boolean,"name": string,"school_id": string,"start_date": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string,"id"?: string,"is_current"?: boolean,"name"?: string,"school_id"?: string,"start_date"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "academic_years_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"achievements": {
                  Row: {
                    "category": string,"code": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string,"icon": string,"id": string,"name": string,"school_id": string,"updated_at": string,"xp_reward": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"code": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description": string,"icon"?: string,"id"?: string,"name": string,"school_id": string,"updated_at"?: string,"xp_reward"?: number
                  }
                  Update: {
                    "category"?: string,"code"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"icon"?: string,"id"?: string,"name"?: string,"school_id"?: string,"updated_at"?: string,"xp_reward"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "achievements_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"admissions": {
                  Row: {
                    "address_enc": string | null,"applicant_name": string,"application_no": string,"applying_for_class_id": string | null,"approved_student_id": string | null,"created_at": string,"created_by": string | null,"date_of_birth": string,"deleted_at": string | null,"gender": Database["public"]['Enums']["gender_type"],"guardian_email": string,"guardian_name": string,"guardian_phone_enc": string | null,"id": string,"previous_school": string | null,"review_notes": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"school_id": string,"status": Database["public"]['Enums']["admission_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_enc"?: string | null,"applicant_name": string,"application_no": string,"applying_for_class_id"?: string | null,"approved_student_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth": string,"deleted_at"?: string | null,"gender"?: Database["public"]['Enums']["gender_type"],"guardian_email": string,"guardian_name": string,"guardian_phone_enc"?: string | null,"id"?: string,"previous_school"?: string | null,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"school_id": string,"status"?: Database["public"]['Enums']["admission_status"],"updated_at"?: string
                  }
                  Update: {
                    "address_enc"?: string | null,"applicant_name"?: string,"application_no"?: string,"applying_for_class_id"?: string | null,"approved_student_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string,"deleted_at"?: string | null,"gender"?: Database["public"]['Enums']["gender_type"],"guardian_email"?: string,"guardian_name"?: string,"guardian_phone_enc"?: string | null,"id"?: string,"previous_school"?: string | null,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"school_id"?: string,"status"?: Database["public"]['Enums']["admission_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admissions_applying_for_class_id_fkey"
      columns: ["applying_for_class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admissions_approved_student_id_fkey"
      columns: ["approved_student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admissions_approved_student_id_fkey"
      columns: ["approved_student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admissions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "admissions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admissions_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"assignments": {
                  Row: {
                    "academic_year_id": string,"attachment_file_ids": (string)[],"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string,"due_at": string,"id": string,"max_marks": number,"school_id": string,"section_id": string,"status": Database["public"]['Enums']["assignment_status"],"subject_id": string,"teacher_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"attachment_file_ids"?: (string)[],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"due_at": string,"id"?: string,"max_marks"?: number,"school_id": string,"section_id": string,"status"?: Database["public"]['Enums']["assignment_status"],"subject_id": string,"teacher_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"attachment_file_ids"?: (string)[],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"due_at"?: string,"id"?: string,"max_marks"?: number,"school_id"?: string,"section_id"?: string,"status"?: Database["public"]['Enums']["assignment_status"],"subject_id"?: string,"teacher_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance": {
                  Row: {
                    "academic_year_id": string,"attendance_date": string,"client_temp_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"marked_by": string | null,"period_id": string | null,"remarks": string | null,"school_id": string,"section_id": string,"status": Database["public"]['Enums']["attendance_status"],"student_id": string,"synced_from_offline": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"attendance_date": string,"client_temp_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"marked_by"?: string | null,"period_id"?: string | null,"remarks"?: string | null,"school_id": string,"section_id": string,"status"?: Database["public"]['Enums']["attendance_status"],"student_id": string,"synced_from_offline"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"attendance_date"?: string,"client_temp_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"marked_by"?: string | null,"period_id"?: string | null,"remarks"?: string | null,"school_id"?: string,"section_id"?: string,"status"?: Database["public"]['Enums']["attendance_status"],"student_id"?: string,"synced_from_offline"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_marked_by_fkey"
      columns: ["marked_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "attendance_marked_by_fkey"
      columns: ["marked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_period_id_fkey"
      columns: ["period_id"]
isOneToOne: false
      referencedRelation: "periods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": Database["public"]['Enums']["audit_action"],"actor_profile_id": string | null,"actor_role": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"entry_hash": string,"id": string,"ip_hash": string | null,"new_data": Json | null,"old_data": Json | null,"prev_hash": string,"record_id": string | null,"school_id": string,"table_name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["audit_action"],"actor_profile_id"?: string | null,"actor_role"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"entry_hash": string,"id"?: string,"ip_hash"?: string | null,"new_data"?: Json | null,"old_data"?: Json | null,"prev_hash"?: string,"record_id"?: string | null,"school_id": string,"table_name": string,"updated_at"?: string
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["audit_action"],"actor_profile_id"?: string | null,"actor_role"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"entry_hash"?: string,"id"?: string,"ip_hash"?: string | null,"new_data"?: Json | null,"old_data"?: Json | null,"prev_hash"?: string,"record_id"?: string | null,"school_id"?: string,"table_name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_profile_id_fkey"
      columns: ["actor_profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "audit_logs_actor_profile_id_fkey"
      columns: ["actor_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_logs_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"class_subjects": {
                  Row: {
                    "class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"periods_per_week": number,"school_id": string,"subject_id": string,"syllabus_total_units": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"periods_per_week"?: number,"school_id": string,"subject_id": string,"syllabus_total_units"?: number,"updated_at"?: string
                  }
                  Update: {
                    "class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"periods_per_week"?: number,"school_id"?: string,"subject_id"?: string,"syllabus_total_units"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "class_subjects_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_subjects_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "class_subjects_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    }
                  ]
                },"classes": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"grade_level": number,"id": string,"name": string,"school_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"grade_level": number,"id"?: string,"name": string,"school_id": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"grade_level"?: number,"id"?: string,"name"?: string,"school_id"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "classes_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "classes_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"concessions": {
                  Row: {
                    "academic_year_id": string,"approved_by": string | null,"concession_type": Database["public"]['Enums']["concession_type"],"created_at": string,"created_by": string | null,"deleted_at": string | null,"fee_item_id": string | null,"id": string,"reason": string,"school_id": string,"student_id": string,"updated_at": string,"value_amount": number
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"approved_by"?: string | null,"concession_type"?: Database["public"]['Enums']["concession_type"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_item_id"?: string | null,"id"?: string,"reason": string,"school_id": string,"student_id": string,"updated_at"?: string,"value_amount": number
                  }
                  Update: {
                    "academic_year_id"?: string,"approved_by"?: string | null,"concession_type"?: Database["public"]['Enums']["concession_type"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"fee_item_id"?: string | null,"id"?: string,"reason"?: string,"school_id"?: string,"student_id"?: string,"updated_at"?: string,"value_amount"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "concessions_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "concessions_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_fee_item_id_fkey"
      columns: ["fee_item_id"]
isOneToOne: false
      referencedRelation: "fee_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"consents": {
                  Row: {
                    "consent_type": Database["public"]['Enums']["consent_type"],"created_at": string,"created_by": string | null,"deleted_at": string | null,"granted": boolean,"granted_at": string | null,"guardian_id": string | null,"id": string,"ip_hash": string | null,"reference_id": string | null,"revoked_at": string | null,"school_id": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_type": Database["public"]['Enums']["consent_type"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"granted"?: boolean,"granted_at"?: string | null,"guardian_id"?: string | null,"id"?: string,"ip_hash"?: string | null,"reference_id"?: string | null,"revoked_at"?: string | null,"school_id": string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "consent_type"?: Database["public"]['Enums']["consent_type"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"granted"?: boolean,"granted_at"?: string | null,"guardian_id"?: string | null,"id"?: string,"ip_hash"?: string | null,"reference_id"?: string | null,"revoked_at"?: string | null,"school_id"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "guardians"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"counsellor_requests": {
                  Row: {
                    "assigned_counsellor_id": string | null,"counsellor_notes_enc": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"message_enc": string | null,"preferred_slot": string | null,"school_id": string,"status": Database["public"]['Enums']["counsellor_status"],"student_id": string,"topic": string,"updated_at": string,"urgency": Database["public"]['Enums']["counsellor_urgency"]
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_counsellor_id"?: string | null,"counsellor_notes_enc"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"message_enc"?: string | null,"preferred_slot"?: string | null,"school_id": string,"status"?: Database["public"]['Enums']["counsellor_status"],"student_id": string,"topic": string,"updated_at"?: string,"urgency"?: Database["public"]['Enums']["counsellor_urgency"]
                  }
                  Update: {
                    "assigned_counsellor_id"?: string | null,"counsellor_notes_enc"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"message_enc"?: string | null,"preferred_slot"?: string | null,"school_id"?: string,"status"?: Database["public"]['Enums']["counsellor_status"],"student_id"?: string,"topic"?: string,"updated_at"?: string,"urgency"?: Database["public"]['Enums']["counsellor_urgency"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "counsellor_requests_assigned_counsellor_id_fkey"
      columns: ["assigned_counsellor_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "counsellor_requests_assigned_counsellor_id_fkey"
      columns: ["assigned_counsellor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counsellor_requests_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counsellor_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counsellor_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"enrollments": {
                  Row: {
                    "academic_year_id": string,"class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"roll_no": number,"school_id": string,"section_id": string,"status": Database["public"]['Enums']["enrollment_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"roll_no": number,"school_id": string,"section_id": string,"status"?: Database["public"]['Enums']["enrollment_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"roll_no"?: number,"school_id"?: string,"section_id"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrollments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"event_signups": {
                  Row: {
                    "attended": boolean,"created_at": string,"created_by": string | null,"deleted_at": string | null,"event_id": string,"id": string,"profile_id": string,"school_id": string,"status": string,"student_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attended"?: boolean,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"event_id": string,"id"?: string,"profile_id": string,"school_id": string,"status"?: string,"student_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "attended"?: boolean,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"event_id"?: string,"id"?: string,"profile_id"?: string,"school_id"?: string,"status"?: string,"student_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_signups_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_signups_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "event_signups_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_signups_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_signups_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_signups_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string,"ends_at": string,"event_type": string,"id": string,"is_club": boolean,"location": string | null,"max_participants": number | null,"registration_deadline": string | null,"school_id": string,"starts_at": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"ends_at": string,"event_type"?: string,"id"?: string,"is_club"?: boolean,"location"?: string | null,"max_participants"?: number | null,"registration_deadline"?: string | null,"school_id": string,"starts_at": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"ends_at"?: string,"event_type"?: string,"id"?: string,"is_club"?: boolean,"location"?: string | null,"max_participants"?: number | null,"registration_deadline"?: string | null,"school_id"?: string,"starts_at"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"exam_subjects": {
                  Row: {
                    "class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"exam_date": string,"exam_id": string,"id": string,"max_marks": number,"pass_marks": number,"room_code": string | null,"school_id": string,"start_time": string,"subject_id": string,"syllabus_notes": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exam_date": string,"exam_id": string,"id"?: string,"max_marks"?: number,"pass_marks"?: number,"room_code"?: string | null,"school_id": string,"start_time"?: string,"subject_id": string,"syllabus_notes"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exam_date"?: string,"exam_id"?: string,"id"?: string,"max_marks"?: number,"pass_marks"?: number,"room_code"?: string | null,"school_id"?: string,"start_time"?: string,"subject_id"?: string,"syllabus_notes"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_subjects_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_subjects_exam_id_fkey"
      columns: ["exam_id"]
isOneToOne: false
      referencedRelation: "exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_subjects_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exam_subjects_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    }
                  ]
                },"exams": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_date": string,"exam_type": string,"id": string,"is_locked": boolean,"is_published": boolean,"name": string,"school_id": string,"start_date": string,"term_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date": string,"exam_type"?: string,"id"?: string,"is_locked"?: boolean,"is_published"?: boolean,"name": string,"school_id": string,"start_date": string,"term_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string,"exam_type"?: string,"id"?: string,"is_locked"?: boolean,"is_published"?: boolean,"name"?: string,"school_id"?: string,"start_date"?: string,"term_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exams_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exams_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exams_term_id_fkey"
      columns: ["term_id"]
isOneToOne: false
      referencedRelation: "terms"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_items": {
                  Row: {
                    "amount_paise": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"due_day": number,"fee_structure_id": string,"id": string,"is_mandatory": boolean,"name": string,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_paise": number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_day"?: number,"fee_structure_id": string,"id"?: string,"is_mandatory"?: boolean,"name": string,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "amount_paise"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_day"?: number,"fee_structure_id"?: string,"id"?: string,"is_mandatory"?: boolean,"name"?: string,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_items_fee_structure_id_fkey"
      columns: ["fee_structure_id"]
isOneToOne: false
      referencedRelation: "fee_structures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_items_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_structures": {
                  Row: {
                    "academic_year_id": string,"class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"frequency": string,"id": string,"is_active": boolean,"name": string,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"frequency"?: string,"id"?: string,"is_active"?: boolean,"name": string,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"frequency"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_structures_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_structures_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_structures_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"files": {
                  Row: {
                    "bucket_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"entity_id": string | null,"entity_type": string,"id": string,"mime_type": string,"object_path": string,"original_name": string,"school_id": string,"sha256_checksum": string | null,"size_bytes": number,"updated_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"entity_id"?: string | null,"entity_type": string,"id"?: string,"mime_type": string,"object_path": string,"original_name": string,"school_id": string,"sha256_checksum"?: string | null,"size_bytes": number,"updated_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "bucket_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"mime_type"?: string,"object_path"?: string,"original_name"?: string,"school_id"?: string,"sha256_checksum"?: string | null,"size_bytes"?: number,"updated_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "files_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "files_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "files_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"grade_scales": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string | null,"grade_letter": string,"grade_point": number,"id": string,"is_default": boolean,"max_pct": number,"min_pct": number,"name": string,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"grade_letter": string,"grade_point": number,"id"?: string,"is_default"?: boolean,"max_pct": number,"min_pct": number,"name"?: string,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"grade_letter"?: string,"grade_point"?: number,"id"?: string,"is_default"?: boolean,"max_pct"?: number,"min_pct"?: number,"name"?: string,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grade_scales_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"guardians": {
                  Row: {
                    "address_enc": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"email": string,"full_name": string,"govt_id_enc": string | null,"id": string,"occupation": string | null,"phone_enc": string | null,"profile_id": string | null,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_enc"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"email": string,"full_name": string,"govt_id_enc"?: string | null,"id"?: string,"occupation"?: string | null,"phone_enc"?: string | null,"profile_id"?: string | null,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address_enc"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"email"?: string,"full_name"?: string,"govt_id_enc"?: string | null,"id"?: string,"occupation"?: string | null,"phone_enc"?: string | null,"profile_id"?: string | null,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardians_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "guardians_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guardians_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "academic_year_id": string,"concession_paise": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"due_date": string,"id": string,"invoice_no": string,"line_items": NonNullable<Json>,"paid_paise": number,"school_id": string,"status": Database["public"]['Enums']["invoice_status"],"student_id": string,"subtotal_paise": number,"title": string,"total_paise": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"concession_paise"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_date": string,"id"?: string,"invoice_no": string,"line_items"?: NonNullable<Json>,"paid_paise"?: number,"school_id": string,"status"?: Database["public"]['Enums']["invoice_status"],"student_id": string,"subtotal_paise": number,"title": string,"total_paise": number,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"concession_paise"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_date"?: string,"id"?: string,"invoice_no"?: string,"line_items"?: NonNullable<Json>,"paid_paise"?: number,"school_id"?: string,"status"?: Database["public"]['Enums']["invoice_status"],"student_id"?: string,"subtotal_paise"?: number,"title"?: string,"total_paise"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"leave_requests": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"end_date": string,"id": string,"reason": string,"requester_profile_id": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"school_id": string,"section_id": string | null,"staff_id": string | null,"start_date": string,"status": Database["public"]['Enums']["leave_status"],"student_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date": string,"id"?: string,"reason": string,"requester_profile_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"school_id": string,"section_id"?: string | null,"staff_id"?: string | null,"start_date": string,"status"?: Database["public"]['Enums']["leave_status"],"student_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string,"id"?: string,"reason"?: string,"requester_profile_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"school_id"?: string,"section_id"?: string | null,"staff_id"?: string | null,"start_date"?: string,"status"?: Database["public"]['Enums']["leave_status"],"student_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leave_requests_requester_profile_id_fkey"
      columns: ["requester_profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "leave_requests_requester_profile_id_fkey"
      columns: ["requester_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "leave_requests_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_plans": {
                  Row: {
                    "class_subject_id": string,"completed_at": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"notes": string | null,"planned_date": string,"school_id": string,"section_id": string | null,"status": Database["public"]['Enums']["lesson_status"],"teacher_id": string,"unit_title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_subject_id": string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"notes"?: string | null,"planned_date": string,"school_id": string,"section_id"?: string | null,"status"?: Database["public"]['Enums']["lesson_status"],"teacher_id": string,"unit_title": string,"updated_at"?: string
                  }
                  Update: {
                    "class_subject_id"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"notes"?: string | null,"planned_date"?: string,"school_id"?: string,"section_id"?: string | null,"status"?: Database["public"]['Enums']["lesson_status"],"teacher_id"?: string,"unit_title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_plans_class_subject_id_fkey"
      columns: ["class_subject_id"]
isOneToOne: false
      referencedRelation: "class_subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_plans_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_plans_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_plans_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_plans_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"library_books": {
                  Row: {
                    "author": string,"available_copies": number,"category": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"isbn": string | null,"school_id": string,"shelf_code": string | null,"title": string,"total_copies": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author": string,"available_copies"?: number,"category"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"isbn"?: string | null,"school_id": string,"shelf_code"?: string | null,"title": string,"total_copies"?: number,"updated_at"?: string
                  }
                  Update: {
                    "author"?: string,"available_copies"?: number,"category"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"isbn"?: string | null,"school_id"?: string,"shelf_code"?: string | null,"title"?: string,"total_copies"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "library_books_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"library_issues": {
                  Row: {
                    "book_id": string,"borrower_profile_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"due_at": string,"fine_paid": boolean,"fine_paise": number,"id": string,"issued_at": string,"issued_by": string | null,"returned_at": string | null,"school_id": string,"status": Database["public"]['Enums']["library_issue_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"borrower_profile_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_at": string,"fine_paid"?: boolean,"fine_paise"?: number,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"returned_at"?: string | null,"school_id": string,"status"?: Database["public"]['Enums']["library_issue_status"],"updated_at"?: string
                  }
                  Update: {
                    "book_id"?: string,"borrower_profile_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"due_at"?: string,"fine_paid"?: boolean,"fine_paise"?: number,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"returned_at"?: string | null,"school_id"?: string,"status"?: Database["public"]['Enums']["library_issue_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "library_issues_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "library_books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "library_issues_borrower_profile_id_fkey"
      columns: ["borrower_profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "library_issues_borrower_profile_id_fkey"
      columns: ["borrower_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "library_issues_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "library_issues_issued_by_fkey"
      columns: ["issued_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "library_issues_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"marks": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"entered_by": string | null,"exam_subject_id": string,"grade_letter": string | null,"id": string,"is_absent": boolean,"marks_obtained": number | null,"remarks": string | null,"school_id": string,"section_id": string,"status": Database["public"]['Enums']["marks_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"entered_by"?: string | null,"exam_subject_id": string,"grade_letter"?: string | null,"id"?: string,"is_absent"?: boolean,"marks_obtained"?: number | null,"remarks"?: string | null,"school_id": string,"section_id": string,"status"?: Database["public"]['Enums']["marks_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"entered_by"?: string | null,"exam_subject_id"?: string,"grade_letter"?: string | null,"id"?: string,"is_absent"?: boolean,"marks_obtained"?: number | null,"remarks"?: string | null,"school_id"?: string,"section_id"?: string,"status"?: Database["public"]['Enums']["marks_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "marks_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_exam_subject_id_fkey"
      columns: ["exam_subject_id"]
isOneToOne: false
      referencedRelation: "exam_subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "attachment_file_id": string | null,"body": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_moderated_hidden": boolean,"reported_at": string | null,"reported_by": string | null,"school_id": string,"sender_profile_id": string,"thread_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attachment_file_id"?: string | null,"body": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_moderated_hidden"?: boolean,"reported_at"?: string | null,"reported_by"?: string | null,"school_id": string,"sender_profile_id": string,"thread_id": string,"updated_at"?: string
                  }
                  Update: {
                    "attachment_file_id"?: string | null,"body"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_moderated_hidden"?: boolean,"reported_at"?: string | null,"reported_by"?: string | null,"school_id"?: string,"sender_profile_id"?: string,"thread_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_attachment_file_id_fkey"
      columns: ["attachment_file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_reported_by_fkey"
      columns: ["reported_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "messages_reported_by_fkey"
      columns: ["reported_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_profile_id_fkey"
      columns: ["sender_profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "messages_sender_profile_id_fkey"
      columns: ["sender_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "threads"
      referencedColumns: ["id"]
    }
                  ]
                },"notice_targets": {
                  Row: {
                    "class_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"notice_id": string,"school_id": string,"section_id": string | null,"target_role": Database["public"]['Enums']["app_role"] | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"notice_id": string,"school_id": string,"section_id"?: string | null,"target_role"?: Database["public"]['Enums']["app_role"] | null,"updated_at"?: string
                  }
                  Update: {
                    "class_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"notice_id"?: string,"school_id"?: string,"section_id"?: string | null,"target_role"?: Database["public"]['Enums']["app_role"] | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notice_targets_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notice_targets_notice_id_fkey"
      columns: ["notice_id"]
isOneToOne: false
      referencedRelation: "notices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notice_targets_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notice_targets_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"notices": {
                  Row: {
                    "body": string,"category": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"expires_at": string | null,"id": string,"is_pinned": boolean,"published_at": string,"reaction_counts": NonNullable<Json>,"school_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"category"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"expires_at"?: string | null,"id"?: string,"is_pinned"?: boolean,"published_at"?: string,"reaction_counts"?: NonNullable<Json>,"school_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"category"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"expires_at"?: string | null,"id"?: string,"is_pinned"?: boolean,"published_at"?: string,"reaction_counts"?: NonNullable<Json>,"school_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notices_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "action_url": string | null,"body": string,"category": string,"channel": Database["public"]['Enums']["notification_channel"],"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"read_at": string | null,"recipient_profile_id": string,"school_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_url"?: string | null,"body": string,"category"?: string,"channel"?: Database["public"]['Enums']["notification_channel"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"read_at"?: string | null,"recipient_profile_id": string,"school_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "action_url"?: string | null,"body"?: string,"category"?: string,"channel"?: Database["public"]['Enums']["notification_channel"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"read_at"?: string | null,"recipient_profile_id"?: string,"school_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_recipient_profile_id_fkey"
      columns: ["recipient_profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "notifications_recipient_profile_id_fkey"
      columns: ["recipient_profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_paise": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"idempotency_key": string,"invoice_id": string,"metadata": NonNullable<Json>,"paid_at": string | null,"provider": Database["public"]['Enums']["payment_provider"],"provider_order_id": string | null,"provider_payment_id": string | null,"recorded_by": string | null,"school_id": string,"status": Database["public"]['Enums']["payment_status"],"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_paise": number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"idempotency_key": string,"invoice_id": string,"metadata"?: NonNullable<Json>,"paid_at"?: string | null,"provider": Database["public"]['Enums']["payment_provider"],"provider_order_id"?: string | null,"provider_payment_id"?: string | null,"recorded_by"?: string | null,"school_id": string,"status"?: Database["public"]['Enums']["payment_status"],"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "amount_paise"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"idempotency_key"?: string,"invoice_id"?: string,"metadata"?: NonNullable<Json>,"paid_at"?: string | null,"provider"?: Database["public"]['Enums']["payment_provider"],"provider_order_id"?: string | null,"provider_payment_id"?: string | null,"recorded_by"?: string | null,"school_id"?: string,"status"?: Database["public"]['Enums']["payment_status"],"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"periods": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"day_of_week": number,"deleted_at": string | null,"end_time": string,"id": string,"is_break": boolean,"period_no": number,"room_code": string | null,"school_id": string,"section_id": string,"staff_id": string | null,"start_time": string,"subject_id": string | null,"timetable_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"day_of_week": number,"deleted_at"?: string | null,"end_time": string,"id"?: string,"is_break"?: boolean,"period_no": number,"room_code"?: string | null,"school_id": string,"section_id": string,"staff_id"?: string | null,"start_time": string,"subject_id"?: string | null,"timetable_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"day_of_week"?: number,"deleted_at"?: string | null,"end_time"?: string,"id"?: string,"is_break"?: boolean,"period_no"?: number,"room_code"?: string | null,"school_id"?: string,"section_id"?: string,"staff_id"?: string | null,"start_time"?: string,"subject_id"?: string | null,"timetable_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "periods_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "periods_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "periods_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "periods_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "periods_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "periods_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "periods_timetable_id_fkey"
      columns: ["timetable_id"]
isOneToOne: false
      referencedRelation: "timetables"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "accent_color": string,"avatar_file_id": string | null,"best_streak": number,"created_at": string,"created_by": string | null,"current_streak": number,"deleted_at": string | null,"email": string,"full_name": string,"id": string,"is_active": boolean,"last_seen_at": string | null,"leaderboard_opt_in": boolean,"must_reset_password": boolean,"preferred_lang": string,"role": Database["public"]['Enums']["app_role"],"school_id": string,"theme": string,"updated_at": string,"user_id": string,"xp_points": number
                  }
                  ComputedFields: never
                  Insert: {
                    "accent_color"?: string,"avatar_file_id"?: string | null,"best_streak"?: number,"created_at"?: string,"created_by"?: string | null,"current_streak"?: number,"deleted_at"?: string | null,"email": string,"full_name": string,"id"?: string,"is_active"?: boolean,"last_seen_at"?: string | null,"leaderboard_opt_in"?: boolean,"must_reset_password"?: boolean,"preferred_lang"?: string,"role": Database["public"]['Enums']["app_role"],"school_id": string,"theme"?: string,"updated_at"?: string,"user_id": string,"xp_points"?: number
                  }
                  Update: {
                    "accent_color"?: string,"avatar_file_id"?: string | null,"best_streak"?: number,"created_at"?: string,"created_by"?: string | null,"current_streak"?: number,"deleted_at"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"last_seen_at"?: string | null,"leaderboard_opt_in"?: boolean,"must_reset_password"?: boolean,"preferred_lang"?: string,"role"?: Database["public"]['Enums']["app_role"],"school_id"?: string,"theme"?: string,"updated_at"?: string,"user_id"?: string,"xp_points"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"ptm_slots": {
                  Row: {
                    "booked_by_guardian_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_time": string,"id": string,"location_or_link": string,"school_id": string,"slot_date": string,"start_time": string,"status": Database["public"]['Enums']["ptm_status"],"student_id": string | null,"teacher_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booked_by_guardian_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_time": string,"id"?: string,"location_or_link"?: string,"school_id": string,"slot_date": string,"start_time": string,"status"?: Database["public"]['Enums']["ptm_status"],"student_id"?: string | null,"teacher_id": string,"updated_at"?: string
                  }
                  Update: {
                    "booked_by_guardian_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_time"?: string,"id"?: string,"location_or_link"?: string,"school_id"?: string,"slot_date"?: string,"start_time"?: string,"status"?: Database["public"]['Enums']["ptm_status"],"student_id"?: string | null,"teacher_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ptm_slots_booked_by_guardian_id_fkey"
      columns: ["booked_by_guardian_id"]
isOneToOne: false
      referencedRelation: "guardians"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ptm_slots_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ptm_slots_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ptm_slots_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ptm_slots_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ptm_slots_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth_secret": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"endpoint": string,"id": string,"is_active": boolean,"p256dh": string,"profile_id": string,"school_id": string,"updated_at": string,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_secret": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"endpoint": string,"id"?: string,"is_active"?: boolean,"p256dh": string,"profile_id": string,"school_id": string,"updated_at"?: string,"user_agent"?: string | null
                  }
                  Update: {
                    "auth_secret"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"endpoint"?: string,"id"?: string,"is_active"?: boolean,"p256dh"?: string,"profile_id"?: string,"school_id"?: string,"updated_at"?: string,"user_agent"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "push_subscriptions_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "push_subscriptions_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"receipts": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"invoice_id": string,"issued_at": string,"payment_id": string,"receipt_no": string,"school_id": string,"student_id": string,"updated_at": string,"verification_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"invoice_id": string,"issued_at"?: string,"payment_id": string,"receipt_no": string,"school_id": string,"student_id": string,"updated_at"?: string,"verification_hash": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"invoice_id"?: string,"issued_at"?: string,"payment_id"?: string,"receipt_no"?: string,"school_id"?: string,"student_id"?: string,"updated_at"?: string,"verification_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "receipts_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: true
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"report_cards": {
                  Row: {
                    "cgpa": number | null,"class_teacher_remark": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"exam_id": string,"id": string,"max_total": number,"overall_grade": string | null,"percentage": number,"published_at": string | null,"school_id": string,"section_id": string,"student_id": string,"total_marks": number,"updated_at": string,"verification_hash": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cgpa"?: number | null,"class_teacher_remark"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exam_id": string,"id"?: string,"max_total"?: number,"overall_grade"?: string | null,"percentage"?: number,"published_at"?: string | null,"school_id": string,"section_id": string,"student_id": string,"total_marks"?: number,"updated_at"?: string,"verification_hash"?: string | null
                  }
                  Update: {
                    "cgpa"?: number | null,"class_teacher_remark"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"exam_id"?: string,"id"?: string,"max_total"?: number,"overall_grade"?: string | null,"percentage"?: number,"published_at"?: string | null,"school_id"?: string,"section_id"?: string,"student_id"?: string,"total_marks"?: number,"updated_at"?: string,"verification_hash"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "report_cards_exam_id_fkey"
      columns: ["exam_id"]
isOneToOne: false
      referencedRelation: "exams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_cards_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_cards_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_cards_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_cards_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string,"display_name": string,"id": string,"permissions": NonNullable<Json>,"requires_mfa": boolean,"role_key": Database["public"]['Enums']["app_role"],"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"display_name": string,"id"?: string,"permissions"?: NonNullable<Json>,"requires_mfa"?: boolean,"role_key": Database["public"]['Enums']["app_role"],"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"display_name"?: string,"id"?: string,"permissions"?: NonNullable<Json>,"requires_mfa"?: boolean,"role_key"?: Database["public"]['Enums']["app_role"],"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "roles_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"schools": {
                  Row: {
                    "board": string,"code": string,"created_at": string,"created_by": string | null,"currency_code": string,"deleted_at": string | null,"id": string,"is_active": boolean,"logo_file_id": string | null,"name": string,"school_id": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board"?: string,"code": string,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"logo_file_id"?: string | null,"name": string,"school_id"?: never,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "board"?: string,"code"?: string,"created_at"?: string,"created_by"?: string | null,"currency_code"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"logo_file_id"?: string | null,"name"?: string,"school_id"?: never,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sections": {
                  Row: {
                    "capacity": number,"class_id": string,"class_teacher_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"name": string,"room_code": string | null,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number,"class_id": string,"class_teacher_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"name": string,"room_code"?: string | null,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "capacity"?: number,"class_id"?: string,"class_teacher_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"name"?: string,"room_code"?: string | null,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sections_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sections_class_teacher_id_fkey"
      columns: ["class_teacher_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sections_class_teacher_id_fkey"
      columns: ["class_teacher_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sections_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_public": boolean,"key": string,"school_id": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_public"?: boolean,"key": string,"school_id": string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_public"?: boolean,"key"?: string,"school_id"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "settings_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"staff": {
                  Row: {
                    "address_enc": string | null,"annual_leave_balance": number,"base_salary_paise": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"department": string,"designation": string,"employee_code": string,"govt_id_enc": string | null,"id": string,"is_active": boolean,"joining_date": string,"phone_enc": string | null,"profile_id": string,"qualification": string | null,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_enc"?: string | null,"annual_leave_balance"?: number,"base_salary_paise"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"department"?: string,"designation": string,"employee_code": string,"govt_id_enc"?: string | null,"id"?: string,"is_active"?: boolean,"joining_date"?: string,"phone_enc"?: string | null,"profile_id": string,"qualification"?: string | null,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address_enc"?: string | null,"annual_leave_balance"?: number,"base_salary_paise"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"department"?: string,"designation"?: string,"employee_code"?: string,"govt_id_enc"?: string | null,"id"?: string,"is_active"?: boolean,"joining_date"?: string,"phone_enc"?: string | null,"profile_id"?: string,"qualification"?: string | null,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "staff_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"student_guardians": {
                  Row: {
                    "can_pickup": boolean,"created_at": string,"created_by": string | null,"deleted_at": string | null,"guardian_id": string,"id": string,"is_primary": boolean,"receive_alerts": boolean,"relationship": string,"school_id": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_pickup"?: boolean,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"guardian_id": string,"id"?: string,"is_primary"?: boolean,"receive_alerts"?: boolean,"relationship": string,"school_id": string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "can_pickup"?: boolean,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"guardian_id"?: string,"id"?: string,"is_primary"?: boolean,"receive_alerts"?: boolean,"relationship"?: string,"school_id"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_guardians_guardian_id_fkey"
      columns: ["guardian_id"]
isOneToOne: false
      referencedRelation: "guardians"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_guardians_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"student_remarks": {
                  Row: {
                    "category": Database["public"]['Enums']["remark_category"],"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_positive": boolean,"remark": string,"school_id": string,"student_id": string,"teacher_id": string,"updated_at": string,"visible_to_parent": boolean,"visible_to_student": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: Database["public"]['Enums']["remark_category"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_positive"?: boolean,"remark": string,"school_id": string,"student_id": string,"teacher_id": string,"updated_at"?: string,"visible_to_parent"?: boolean,"visible_to_student"?: boolean
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["remark_category"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_positive"?: boolean,"remark"?: string,"school_id"?: string,"student_id"?: string,"teacher_id"?: string,"updated_at"?: string,"visible_to_parent"?: boolean,"visible_to_student"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_remarks_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_remarks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_remarks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_remarks_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_remarks_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"students": {
                  Row: {
                    "address_enc": string | null,"admission_no": string,"blood_group": string | null,"created_at": string,"created_by": string | null,"date_of_birth": string,"deleted_at": string | null,"first_name": string,"gender": Database["public"]['Enums']["gender_type"],"govt_id_enc": string | null,"house_name": string | null,"id": string,"last_name": string,"medical_notes_enc": string | null,"phone_enc": string | null,"profile_id": string | null,"school_id": string,"status": Database["public"]['Enums']["enrollment_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_enc"?: string | null,"admission_no": string,"blood_group"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth": string,"deleted_at"?: string | null,"first_name": string,"gender"?: Database["public"]['Enums']["gender_type"],"govt_id_enc"?: string | null,"house_name"?: string | null,"id"?: string,"last_name"?: string,"medical_notes_enc"?: string | null,"phone_enc"?: string | null,"profile_id"?: string | null,"school_id": string,"status"?: Database["public"]['Enums']["enrollment_status"],"updated_at"?: string
                  }
                  Update: {
                    "address_enc"?: string | null,"admission_no"?: string,"blood_group"?: string | null,"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string,"deleted_at"?: string | null,"first_name"?: string,"gender"?: Database["public"]['Enums']["gender_type"],"govt_id_enc"?: string | null,"house_name"?: string | null,"id"?: string,"last_name"?: string,"medical_notes_enc"?: string | null,"phone_enc"?: string | null,"profile_id"?: string | null,"school_id"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "students_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "students_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"study_materials": {
                  Row: {
                    "class_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string,"external_url": string | null,"file_id": string | null,"id": string,"material_type": Database["public"]['Enums']["material_type"],"school_id": string,"section_id": string | null,"subject_id": string,"teacher_id": string,"title": string,"unit_name": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"external_url"?: string | null,"file_id"?: string | null,"id"?: string,"material_type"?: Database["public"]['Enums']["material_type"],"school_id": string,"section_id"?: string | null,"subject_id": string,"teacher_id": string,"title": string,"unit_name"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "class_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"external_url"?: string | null,"file_id"?: string | null,"id"?: string,"material_type"?: Database["public"]['Enums']["material_type"],"school_id"?: string,"section_id"?: string | null,"subject_id"?: string,"teacher_id"?: string,"title"?: string,"unit_name"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "study_materials_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_materials_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_materials_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_materials_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_materials_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_materials_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "study_materials_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"subjects": {
                  Row: {
                    "code": string,"color_token": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_elective": boolean,"name": string,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"color_token"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_elective"?: boolean,"name": string,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"color_token"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_elective"?: boolean,"name"?: string,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subjects_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"submissions": {
                  Row: {
                    "assignment_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"feedback": string | null,"file_ids": (string)[],"graded_at": string | null,"graded_by": string | null,"id": string,"is_late": boolean,"marks_obtained": number | null,"note": string | null,"school_id": string,"status": Database["public"]['Enums']["submission_status"],"student_id": string,"submitted_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignment_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"feedback"?: string | null,"file_ids"?: (string)[],"graded_at"?: string | null,"graded_by"?: string | null,"id"?: string,"is_late"?: boolean,"marks_obtained"?: number | null,"note"?: string | null,"school_id": string,"status"?: Database["public"]['Enums']["submission_status"],"student_id": string,"submitted_at"?: string,"updated_at"?: string
                  }
                  Update: {
                    "assignment_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"feedback"?: string | null,"file_ids"?: (string)[],"graded_at"?: string | null,"graded_by"?: string | null,"id"?: string,"is_late"?: boolean,"marks_obtained"?: number | null,"note"?: string | null,"school_id"?: string,"status"?: Database["public"]['Enums']["submission_status"],"student_id"?: string,"submitted_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_assignment_id_fkey"
      columns: ["assignment_id"]
isOneToOne: false
      referencedRelation: "assignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_graded_by_fkey"
      columns: ["graded_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_graded_by_fkey"
      columns: ["graded_by"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"teacher_assignments": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_class_teacher": boolean,"school_id": string,"section_id": string,"staff_id": string,"subject_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_class_teacher"?: boolean,"school_id": string,"section_id": string,"staff_id": string,"subject_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_class_teacher"?: boolean,"school_id"?: string,"section_id"?: string,"staff_id"?: string,"subject_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teacher_assignments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_assignments_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_assignments_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_assignments_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_assignments_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff_directory_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_assignments_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    }
                  ]
                },"terms": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"end_date": string,"id": string,"name": string,"school_id": string,"start_date": string,"updated_at": string,"weightage_pct": number
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date": string,"id"?: string,"name": string,"school_id": string,"start_date": string,"updated_at"?: string,"weightage_pct"?: number
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"end_date"?: string,"id"?: string,"name"?: string,"school_id"?: string,"start_date"?: string,"updated_at"?: string,"weightage_pct"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "terms_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "terms_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"threads": {
                  Row: {
                    "created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_locked": boolean,"moderation_status": string,"participant_profile_ids": (string)[],"school_id": string,"section_id": string | null,"student_id": string | null,"subject": string,"thread_type": Database["public"]['Enums']["thread_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_locked"?: boolean,"moderation_status"?: string,"participant_profile_ids"?: (string)[],"school_id": string,"section_id"?: string | null,"student_id"?: string | null,"subject": string,"thread_type": Database["public"]['Enums']["thread_type"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_locked"?: boolean,"moderation_status"?: string,"participant_profile_ids"?: (string)[],"school_id"?: string,"section_id"?: string | null,"student_id"?: string | null,"subject"?: string,"thread_type"?: Database["public"]['Enums']["thread_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "threads_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threads_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threads_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threads_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"timetables": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"effective_from": string,"id": string,"is_active": boolean,"name": string,"school_id": string,"section_id": string,"term_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"effective_from"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"school_id": string,"section_id": string,"term_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"effective_from"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"school_id"?: string,"section_id"?: string,"term_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "timetables_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetables_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetables_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timetables_term_id_fkey"
      columns: ["term_id"]
isOneToOne: false
      referencedRelation: "terms"
      referencedColumns: ["id"]
    }
                  ]
                },"transport_assignments": {
                  Row: {
                    "academic_year_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_active": boolean,"route_id": string,"school_id": string,"stop_id": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"route_id": string,"school_id": string,"stop_id": string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "academic_year_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"route_id"?: string,"school_id"?: string,"stop_id"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transport_assignments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transport_assignments_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "transport_routes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transport_assignments_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transport_assignments_stop_id_fkey"
      columns: ["stop_id"]
isOneToOne: false
      referencedRelation: "transport_stops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transport_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transport_assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                },"transport_routes": {
                  Row: {
                    "capacity": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"driver_name": string,"driver_phone_enc": string | null,"id": string,"name": string,"route_code": string,"school_id": string,"status_note": string,"updated_at": string,"vehicle_no": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"driver_name": string,"driver_phone_enc"?: string | null,"id"?: string,"name": string,"route_code": string,"school_id": string,"status_note"?: string,"updated_at"?: string,"vehicle_no": string
                  }
                  Update: {
                    "capacity"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"driver_name"?: string,"driver_phone_enc"?: string | null,"id"?: string,"name"?: string,"route_code"?: string,"school_id"?: string,"status_note"?: string,"updated_at"?: string,"vehicle_no"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transport_routes_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"transport_stops": {
                  Row: {
                    "afternoon_eta": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"morning_eta": string,"route_id": string,"school_id": string,"stop_name": string,"stop_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "afternoon_eta": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"morning_eta": string,"route_id": string,"school_id": string,"stop_name": string,"stop_order": number,"updated_at"?: string
                  }
                  Update: {
                    "afternoon_eta"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"morning_eta"?: string,"route_id"?: string,"school_id"?: string,"stop_name"?: string,"stop_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transport_stops_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "transport_routes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transport_stops_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"user_badges": {
                  Row: {
                    "achievement_id": string,"awarded_at": string,"context_note": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"profile_id": string,"school_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_id": string,"awarded_at"?: string,"context_note"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"profile_id": string,"school_id": string,"updated_at"?: string
                  }
                  Update: {
                    "achievement_id"?: string,"awarded_at"?: string,"context_note"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"profile_id"?: string,"school_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_badges_achievement_id_fkey"
      columns: ["achievement_id"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_badges_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "user_badges_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_badges_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"wellbeing_checkins": {
                  Row: {
                    "checkin_date": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"is_anonymous": boolean,"mood_score": number,"mood_tag": string | null,"note_enc": string | null,"school_id": string,"student_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checkin_date"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_anonymous"?: boolean,"mood_score": number,"mood_tag"?: string | null,"note_enc"?: string | null,"school_id": string,"student_id": string,"updated_at"?: string
                  }
                  Update: {
                    "checkin_date"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"is_anonymous"?: boolean,"mood_score"?: number,"mood_tag"?: string | null,"note_enc"?: string | null,"school_id"?: string,"student_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wellbeing_checkins_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wellbeing_checkins_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wellbeing_checkins_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students_directory_v"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "opt_in_effort_leaderboard_v": {
                  Row: {
                    "current_streak": number,"full_name": string,"profile_id": string,"school_id": string,"section_id": string,"xp_points": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "enrollments_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profiles_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_directory_v": {
                  Row: {
                    "department": string,"designation": string,"employee_code": string,"full_name": string,"id": string,"is_active": boolean,"profile_id": string,"school_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "staff_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "opt_in_effort_leaderboard_v"
      referencedColumns: ["profile_id"]
    },{
      foreignKeyName: "staff_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                },"students_directory_v": {
                  Row: {
                    "academic_year_id": string | null,"admission_no": string,"class_id": string | null,"first_name": string,"id": string,"last_name": string,"roll_no": number | null,"school_id": string,"section_id": string | null,"status": Database["public"]['Enums']["enrollment_status"]
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "enrollments_academic_year_id_fkey"
      columns: ["academic_year_id"]
isOneToOne: false
      referencedRelation: "academic_years"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrollments_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "students_school_id_fkey"
      columns: ["school_id"]
isOneToOne: false
      referencedRelation: "schools"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "current_app_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["app_role"]
                           },
"current_guardian_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_profile_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_school_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_staff_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"current_student_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"custom_access_token_hook":
{ Args: { "event": Json }; Returns: Json
                           },
"fn_redact_sensitive_jsonb":
{ Args: { "p_row": Json }; Returns: Json
                           },
"get_admin_dashboard_summary":
{ Args: { "p_school_id": string }; Returns: Json
                           },
"get_opt_in_class_leaderboard":
{ Args: { "p_section_id": string }; Returns: {
              "current_streak": number,"display_name": string,"profile_id": string,"rank_position": number,"xp_points": number
            }[]
                           },
"has_aal2":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_class_teacher_of":
{ Args: { "p_section_id": string }; Returns: boolean
                           },
"is_parent_of":
{ Args: { "p_student_id": string }; Returns: boolean
                           },
"is_parent_of_section":
{ Args: { "p_section_id": string }; Returns: boolean
                           },
"is_staff_role":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_student_enrolled_in_section":
{ Args: { "p_section_id": string }; Returns: boolean
                           },
"is_teacher_of":
{ Args: { "p_section_id": string }; Returns: boolean
                           },
"is_teacher_of_class":
{ Args: { "p_class_id": string }; Returns: boolean
                           },
"is_teacher_of_student":
{ Args: { "p_student_id": string }; Returns: boolean
                           },
"purge_expired_retention":
{ Args: { "p_school_id": string }; Returns: Json
                           },
"read_counsellor_request":
{ Args: { "p_request_id": string }; Returns: {
              "counsellor_notes_enc": string,"id": string,"message_enc": string,"preferred_slot": string,"status": Database["public"]['Enums']["counsellor_status"],"student_id": string,"topic": string,"urgency": Database["public"]['Enums']["counsellor_urgency"]
            }[]
                           },
"read_student_sensitive_record":
{ Args: { "p_student_id": string }; Returns: {
              "address_enc": string,"govt_id_enc": string,"medical_notes_enc": string,"phone_enc": string,"student_id": string
            }[]
                           }
          }
          Enums: {
            "admission_status": "submitted"|"under_review"|"approved"|"rejected"|"waitlisted","app_role": "super_admin"|"admin"|"class_teacher"|"teacher"|"accountant"|"librarian"|"transport_manager"|"counsellor"|"student"|"parent","assignment_status": "draft"|"published"|"closed","attendance_status": "present"|"absent"|"late"|"excused","audit_action": "INSERT"|"UPDATE"|"DELETE"|"READ_SENSITIVE"|"AUTH"|"EXPORT","concession_type": "percent"|"fixed","consent_type": "dpdp_account"|"field_trip"|"photo_media"|"ai_helper","counsellor_status": "open"|"scheduled"|"resolved","counsellor_urgency": "normal"|"soon"|"urgent","enrollment_status": "active"|"promoted"|"transferred"|"graduated"|"withdrawn","gender_type": "female"|"male"|"non_binary"|"prefer_not_to_say","invoice_status": "pending"|"partial"|"paid"|"overdue"|"void","leave_status": "pending"|"approved"|"rejected"|"cancelled","lesson_status": "planned"|"in_progress"|"completed","library_issue_status": "issued"|"returned"|"overdue"|"lost","marks_status": "draft"|"submitted"|"locked","material_type": "notes"|"video_link"|"prev_paper"|"syllabus","notification_channel": "in_app"|"push"|"email","payment_provider": "razorpay"|"stripe"|"offline_cash"|"offline_cheque"|"offline_upi","payment_status": "initiated"|"captured"|"failed"|"refunded","ptm_status": "available"|"booked"|"cancelled","remark_category": "praise"|"effort"|"conduct"|"improvement","submission_status": "submitted"|"graded"|"returned","thread_type": "parent_teacher"|"student_doubt"|"counsellor_escalation"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "admission_status": ["submitted", "under_review", "approved", "rejected", "waitlisted"],"app_role": ["super_admin", "admin", "class_teacher", "teacher", "accountant", "librarian", "transport_manager", "counsellor", "student", "parent"],"assignment_status": ["draft", "published", "closed"],"attendance_status": ["present", "absent", "late", "excused"],"audit_action": ["INSERT", "UPDATE", "DELETE", "READ_SENSITIVE", "AUTH", "EXPORT"],"concession_type": ["percent", "fixed"],"consent_type": ["dpdp_account", "field_trip", "photo_media", "ai_helper"],"counsellor_status": ["open", "scheduled", "resolved"],"counsellor_urgency": ["normal", "soon", "urgent"],"enrollment_status": ["active", "promoted", "transferred", "graduated", "withdrawn"],"gender_type": ["female", "male", "non_binary", "prefer_not_to_say"],"invoice_status": ["pending", "partial", "paid", "overdue", "void"],"leave_status": ["pending", "approved", "rejected", "cancelled"],"lesson_status": ["planned", "in_progress", "completed"],"library_issue_status": ["issued", "returned", "overdue", "lost"],"marks_status": ["draft", "submitted", "locked"],"material_type": ["notes", "video_link", "prev_paper", "syllabus"],"notification_channel": ["in_app", "push", "email"],"payment_provider": ["razorpay", "stripe", "offline_cash", "offline_cheque", "offline_upi"],"payment_status": ["initiated", "captured", "failed", "refunded"],"ptm_status": ["available", "booked", "cancelled"],"remark_category": ["praise", "effort", "conduct", "improvement"],"submission_status": ["submitted", "graded", "returned"],"thread_type": ["parent_teacher", "student_doubt", "counsellor_escalation"]
          }
        }
} as const
