import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  numeric,
  date,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ──────────────────────────────────────
// 1. users — 사용자
// ──────────────────────────────────────
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    phone: varchar("phone", { length: 20 }),
    role: varchar("role", { length: 20 }).notNull().default("client"), // admin | consultant | client
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("users_email_idx").on(t.email),
    index("users_role_idx").on(t.role),
  ],
);

// ──────────────────────────────────────
// 2. clients — 고객 기업 정보 (핵심 테이블)
// ──────────────────────────────────────
export const clients = pgTable(
  "clients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    // 기본정보
    companyName: varchar("company_name", { length: 200 }).notNull(),
    ceoName: varchar("ceo_name", { length: 100 }).notNull(),
    businessNumber: varchar("business_number", { length: 20 }).notNull(),
    industryCode: varchar("industry_code", { length: 20 }),
    industryName: varchar("industry_name", { length: 200 }),
    address: text("address"),
    phone: varchar("phone", { length: 20 }),
    email: varchar("email", { length: 255 }),
    establishedDate: date("established_date"),
    employeeCount: integer("employee_count"),
    status: varchar("status", { length: 20 }).notNull().default("new"), // new|consulting|diagnosed|applying|approved|completed
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),

    // 재무정보
    annualRevenue: numeric("annual_revenue", { precision: 15, scale: 0 }),
    annualRevenueYear1: numeric("annual_revenue_year1", { precision: 15, scale: 0 }),
    annualRevenueYear2: numeric("annual_revenue_year2", { precision: 15, scale: 0 }),
    annualRevenueYear3: numeric("annual_revenue_year3", { precision: 15, scale: 0 }),
    operatingProfit: numeric("operating_profit", { precision: 15, scale: 0 }),
    totalDebt: numeric("total_debt", { precision: 15, scale: 0 }),
    totalAssets: numeric("total_assets", { precision: 15, scale: 0 }),

    // 신용정보
    niceScore: integer("nice_score"),
    kcbScore: integer("kcb_score"),
    hasDelinquency: boolean("has_delinquency").default(false),
    delinquencyDetail: text("delinquency_detail"),
    hasGovernmentLoan: boolean("has_government_loan").default(false),
    governmentLoanDate: date("government_loan_date"),
    governmentLoanAmount: numeric("government_loan_amount", { precision: 15, scale: 0 }),
    privateLoanAmount: numeric("private_loan_amount", { precision: 15, scale: 0 }),

    // 슈가 7항목
    insuranceEmployeeCount: integer("insurance_employee_count"),
    revenueYear1: numeric("revenue_year1", { precision: 15, scale: 0 }),
    revenueYear2: numeric("revenue_year2", { precision: 15, scale: 0 }),
    revenueYear3: numeric("revenue_year3", { precision: 15, scale: 0 }),
    creditScoreNice: integer("credit_score_nice"),
    creditScoreKcb: integer("credit_score_kcb"),
    hasDelinquencyHistory: boolean("has_delinquency_history").default(false),

    // 15대 심사항목
    hasErp: boolean("has_erp").default(false),
    hasIso9001: boolean("has_iso_9001").default(false),
    hasIso14001: boolean("has_iso_14001").default(false),
    hasIso45001: boolean("has_iso_45001").default(false),
    hasInnobiz: boolean("has_innobiz").default(false),
    hasMainbiz: boolean("has_mainbiz").default(false),
    hasVenture: boolean("has_venture").default(false),
    ipCount: integer("ip_count").default(0),
    hasFireSafety: boolean("has_fire_safety").default(false),
    hasOsha: boolean("has_osha").default(false),
    hasEsg: boolean("has_esg").default(false),
    facilityAge: integer("facility_age"),
    hasCeoLicense: boolean("has_ceo_license").default(false),
    ceoLicenseDetail: text("ceo_license_detail"),
    hasWorkspaceMgmt: boolean("has_workspace_mgmt").default(false),
    revenueTrend: varchar("revenue_trend", { length: 20 }), // increasing|stable|decreasing
    ceoPersonalLoanAmount: numeric("ceo_personal_loan_amount", { precision: 15, scale: 0 }),

    // 메모
    consultantNotes: text("consultant_notes"),
  },
  (t) => [
    index("clients_user_id_idx").on(t.userId),
    index("clients_status_idx").on(t.status),
    index("clients_business_number_idx").on(t.businessNumber),
    index("clients_company_name_idx").on(t.companyName),
  ],
);

// ──────────────────────────────────────
// 3. policy_funds — 정책자금 DB
// ──────────────────────────────────────
export const policyFunds = pgTable(
  "policy_funds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 300 }).notNull(),
    agency: varchar("agency", { length: 200 }),
    category: varchar("category", { length: 30 }), // finance|tech|manpower|export|domestic|startup|management|other
    region: varchar("region", { length: 100 }),
    interestRate: numeric("interest_rate", { precision: 5, scale: 2 }),
    maxAmount: numeric("max_amount", { precision: 15, scale: 0 }),
    minAmount: numeric("min_amount", { precision: 15, scale: 0 }),
    conditions: text("conditions"),
    eligibility: text("eligibility"),
    requiredDocs: text("required_docs"),
    deadline: date("deadline"),
    applicationUrl: text("application_url"),
    source: varchar("source", { length: 20 }).default("manual"), // bizinfo|manual
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("policy_funds_category_idx").on(t.category),
    index("policy_funds_region_idx").on(t.region),
    index("policy_funds_is_active_idx").on(t.isActive),
    index("policy_funds_deadline_idx").on(t.deadline),
  ],
);

// ──────────────────────────────────────
// 4. diagnosis_results — AI 진단 결과
// ──────────────────────────────────────
export const diagnosisResults = pgTable(
  "diagnosis_results",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    financialScore: integer("financial_score"),
    creditScore: integer("credit_score"),
    riskScore: integer("risk_score"),
    approvalScore: integer("approval_score"),
    certificationScore: integer("certification_score"),
    matchedFunds: jsonb("matched_funds"),
    roadmap: jsonb("roadmap"),
    boostFactors: jsonb("boost_factors"),
    riskFactors: jsonb("risk_factors"),
    optimalOrder: text("optimal_order"),
    summary: text("summary"),
    llmResponse: text("llm_response"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("diagnosis_results_client_id_idx").on(t.clientId),
  ],
);

// ──────────────────────────────────────
// 5. business_plans — 사업계획서
// ──────────────────────────────────────
export const businessPlans = pgTable(
  "business_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    diagnosisId: uuid("diagnosis_id").references(() => diagnosisResults.id, {
      onDelete: "set null",
    }),
    title: varchar("title", { length: 300 }).notNull(),
    content: text("content"),
    planType: varchar("plan_type", { length: 30 }), // bank|direct|vulnerable|patent|software|photo|research|logo|banner
    version: integer("version").default(1),
    status: varchar("status", { length: 20 }).default("draft"), // draft|review|final
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("business_plans_client_id_idx").on(t.clientId),
    index("business_plans_plan_type_idx").on(t.planType),
    index("business_plans_status_idx").on(t.status),
  ],
);

// ──────────────────────────────────────
// 6. negotiation_sessions — 협상 코칭
// ──────────────────────────────────────
export const negotiationSessions = pgTable(
  "negotiation_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    rejectionType: varchar("rejection_type", { length: 30 }), // revenue|credit|industry|docs|limit|existing_loan|plan
    rejectionReason: text("rejection_reason"),
    counterScript: text("counter_script"),
    alternativeFunds: jsonb("alternative_funds"),
    fieldStrategy: text("field_strategy"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("negotiation_sessions_client_id_idx").on(t.clientId),
  ],
);

// ──────────────────────────────────────
// 7. learning_data — 학습 데이터
// ──────────────────────────────────────
export const learningData = pgTable(
  "learning_data",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id").references(() => clients.id, {
      onDelete: "set null",
    }),
    fundId: uuid("fund_id").references(() => policyFunds.id, {
      onDelete: "set null",
    }),
    result: varchar("result", { length: 20 }), // approved|rejected
    approvedAmount: numeric("approved_amount", { precision: 15, scale: 0 }),
    agency: varchar("agency", { length: 200 }),
    rejectionReason: text("rejection_reason"),
    snapshot: jsonb("snapshot"),
    feedback: text("feedback"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("learning_data_client_id_idx").on(t.clientId),
    index("learning_data_fund_id_idx").on(t.fundId),
    index("learning_data_result_idx").on(t.result),
  ],
);

// ──────────────────────────────────────
// 8. notifications — 알림
// ──────────────────────────────────────
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 20 }), // deadline|status_change|system
    title: varchar("title", { length: 300 }).notNull(),
    message: text("message"),
    isRead: boolean("is_read").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("notifications_user_id_idx").on(t.userId),
    index("notifications_is_read_idx").on(t.isRead),
  ],
);

// ──────────────────────────────────────
// 9. chat_history — AI 채팅 이력
// ──────────────────────────────────────
export const chatHistory = pgTable(
  "chat_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id").references(() => clients.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 20 }).notNull(), // user|assistant
    content: text("content").notNull(),
    mode: varchar("mode", { length: 20 }), // general|limit_calc|docs|teacher|practice
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("chat_history_client_id_idx").on(t.clientId),
    index("chat_history_user_id_idx").on(t.userId),
    index("chat_history_mode_idx").on(t.mode),
  ],
);

// ──────────────────────────────────────
// 10. education_progress — 선생님모드 학습 진도
// ──────────────────────────────────────
export const educationProgress = pgTable(
  "education_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    step: integer("step").notNull(), // 1~7
    stepTitle: varchar("step_title", { length: 200 }),
    status: varchar("status", { length: 20 }).default("not_started"), // not_started|in_progress|completed
    quizScore: integer("quiz_score"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("education_progress_user_id_idx").on(t.userId),
  ],
);

// ──────────────────────────────────────
// 11. practice_sessions — 실전연습 기록
// ──────────────────────────────────────
export const practiceSessions = pgTable(
  "practice_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scenarioType: varchar("scenario_type", { length: 30 }), // sinbo_visit|sojingong_call|bank_consult|kibo_interview
    conversation: jsonb("conversation"),
    score: integer("score"),
    feedback: text("feedback"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("practice_sessions_user_id_idx").on(t.userId),
    index("practice_sessions_scenario_type_idx").on(t.scenarioType),
  ],
);

// ──────────────────────────────────────
// 12. bp_examples — 업종별 사업계획서 예시
// ──────────────────────────────────────
export const bpExamples = pgTable(
  "bp_examples",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    industryCategory: varchar("industry_category", { length: 30 }), // restaurant|retail|manufacturing|wholesale|it_service|food_service
    title: varchar("title", { length: 300 }).notNull(),
    content: text("content"),
    tags: text("tags"),
    usageCount: integer("usage_count").default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("bp_examples_industry_category_idx").on(t.industryCategory),
  ],
);

// ──────────────────────────────────────
// 13. fund_limit_matrix — 한도 매트릭스
// ──────────────────────────────────────
export const fundLimitMatrix = pgTable(
  "fund_limit_matrix",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    chunk: text("chunk").notNull(), // CHUNK1 | CHUNK2
    industryCategory: text("industry_category").notNull(), // 도소매, 서비스, 숙박, 음식점, 제조, IT, OEM
    revenueBracket: text("revenue_bracket").notNull(), // 0-5000만, 5000만-1억, ...
    lCode: text("l_code").notNull(), // L1~L6
    lCodeName: text("l_code_name").notNull(),
    agency: text("agency").notNull(),
    minAmount: integer("min_amount").notNull(), // 만원 단위
    maxAmount: integer("max_amount").notNull(),
    interestRateMin: text("interest_rate_min"),
    interestRateMax: text("interest_rate_max"),
    isBlocked: boolean("is_blocked").default(false).notNull(),
    blockReason: text("block_reason"),
    sharedGroup: text("shared_group"),
    maxSharedAmount: integer("max_shared_amount"),
    priority: integer("priority").default(0),
    requirements: text("requirements"),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("flm_chunk_idx").on(t.chunk),
    index("flm_industry_category_idx").on(t.industryCategory),
    index("flm_revenue_bracket_idx").on(t.revenueBracket),
    index("flm_l_code_idx").on(t.lCode),
    index("flm_is_blocked_idx").on(t.isBlocked),
    index("flm_chunk_revenue_idx").on(t.chunk, t.revenueBracket),
  ],
);

// ──────────────────────────────────────
// 14. bizinfo_announcements — 기업마당 공고
// ──────────────────────────────────────
export const bizinfoAnnouncements = pgTable(
  "bizinfo_announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pblancId: text("pblanc_id").notNull().unique(),
    pblancNm: text("pblanc_nm").notNull(),
    jrsdInsttNm: text("jrsd_instt_nm"),
    excInsttNm: text("exc_instt_nm"),
    rcptInsttNm: text("rcpt_instt_nm"),
    bsnsSumryCn: text("bsns_sumry_cn"),
    rceptBeginDe: text("rcept_begin_de"),
    rceptEndDe: text("rcept_end_de"),
    pblancUrl: text("pblanc_url"),
    hashtag: text("hashtag"),
    areaNm: text("area_nm"),
    creatPnttm: text("creat_pnttm"),
    isActive: boolean("is_active").default(true),
    syncedAt: timestamp("synced_at").defaultNow(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("bizinfo_pblanc_id_idx").on(t.pblancId),
    index("bizinfo_hashtag_idx").on(t.hashtag),
    index("bizinfo_area_nm_idx").on(t.areaNm),
    index("bizinfo_is_active_idx").on(t.isActive),
  ],
);

// ──────────────────────────────────────
// Relations
// ──────────────────────────────────────
export const usersRelations = relations(users, ({ many }) => ({
  clients: many(clients),
  notifications: many(notifications),
  chatHistory: many(chatHistory),
  educationProgress: many(educationProgress),
  practiceSessions: many(practiceSessions),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user: one(users, { fields: [clients.userId], references: [users.id] }),
  diagnosisResults: many(diagnosisResults),
  businessPlans: many(businessPlans),
  negotiationSessions: many(negotiationSessions),
  learningData: many(learningData),
  chatHistory: many(chatHistory),
}));

export const policyFundsRelations = relations(policyFunds, ({ many }) => ({
  learningData: many(learningData),
}));

export const diagnosisResultsRelations = relations(diagnosisResults, ({ one, many }) => ({
  client: one(clients, { fields: [diagnosisResults.clientId], references: [clients.id] }),
  businessPlans: many(businessPlans),
}));

export const businessPlansRelations = relations(businessPlans, ({ one }) => ({
  client: one(clients, { fields: [businessPlans.clientId], references: [clients.id] }),
  diagnosis: one(diagnosisResults, { fields: [businessPlans.diagnosisId], references: [diagnosisResults.id] }),
}));

export const negotiationSessionsRelations = relations(negotiationSessions, ({ one }) => ({
  client: one(clients, { fields: [negotiationSessions.clientId], references: [clients.id] }),
}));

export const learningDataRelations = relations(learningData, ({ one }) => ({
  client: one(clients, { fields: [learningData.clientId], references: [clients.id] }),
  fund: one(policyFunds, { fields: [learningData.fundId], references: [policyFunds.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const chatHistoryRelations = relations(chatHistory, ({ one }) => ({
  client: one(clients, { fields: [chatHistory.clientId], references: [clients.id] }),
  user: one(users, { fields: [chatHistory.userId], references: [users.id] }),
}));

export const educationProgressRelations = relations(educationProgress, ({ one }) => ({
  user: one(users, { fields: [educationProgress.userId], references: [users.id] }),
}));

export const practiceSessionsRelations = relations(practiceSessions, ({ one }) => ({
  user: one(users, { fields: [practiceSessions.userId], references: [users.id] }),
}));
