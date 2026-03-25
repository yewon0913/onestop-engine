import "dotenv/config";
import postgres from "postgres";

const client = postgres(process.env.DATABASE_URL!);

async function createTables() {
  console.log("Creating fund_limit_matrix table...");
  await client.unsafe(`
    CREATE TABLE IF NOT EXISTS fund_limit_matrix (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      chunk text NOT NULL,
      industry_category text NOT NULL,
      revenue_bracket text NOT NULL,
      l_code text NOT NULL,
      l_code_name text NOT NULL,
      agency text NOT NULL,
      min_amount integer NOT NULL,
      max_amount integer NOT NULL,
      interest_rate_min text,
      interest_rate_max text,
      is_blocked boolean NOT NULL DEFAULT false,
      block_reason text,
      shared_group text,
      max_shared_amount integer,
      priority integer DEFAULT 0,
      requirements text,
      notes text,
      created_at timestamp DEFAULT now() NOT NULL,
      updated_at timestamp DEFAULT now() NOT NULL
    );

    CREATE INDEX IF NOT EXISTS flm_chunk_idx ON fund_limit_matrix (chunk);
    CREATE INDEX IF NOT EXISTS flm_industry_category_idx ON fund_limit_matrix (industry_category);
    CREATE INDEX IF NOT EXISTS flm_revenue_bracket_idx ON fund_limit_matrix (revenue_bracket);
    CREATE INDEX IF NOT EXISTS flm_l_code_idx ON fund_limit_matrix (l_code);
    CREATE INDEX IF NOT EXISTS flm_is_blocked_idx ON fund_limit_matrix (is_blocked);
    CREATE INDEX IF NOT EXISTS flm_chunk_revenue_idx ON fund_limit_matrix (chunk, revenue_bracket);
  `);
  console.log("✅ fund_limit_matrix created");

  console.log("Creating bizinfo_announcements table...");
  await client.unsafe(`
    CREATE TABLE IF NOT EXISTS bizinfo_announcements (
      id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      pblanc_id text NOT NULL UNIQUE,
      pblanc_nm text NOT NULL,
      jrsd_instt_nm text,
      exc_instt_nm text,
      rcpt_instt_nm text,
      bsns_sumry_cn text,
      rcept_begin_de text,
      rcept_end_de text,
      pblanc_url text,
      hashtag text,
      area_nm text,
      creat_pnttm text,
      is_active boolean DEFAULT true,
      synced_at timestamp DEFAULT now(),
      created_at timestamp DEFAULT now() NOT NULL,
      updated_at timestamp DEFAULT now() NOT NULL
    );

    CREATE INDEX IF NOT EXISTS bizinfo_pblanc_id_idx ON bizinfo_announcements (pblanc_id);
    CREATE INDEX IF NOT EXISTS bizinfo_hashtag_idx ON bizinfo_announcements (hashtag);
    CREATE INDEX IF NOT EXISTS bizinfo_area_nm_idx ON bizinfo_announcements (area_nm);
    CREATE INDEX IF NOT EXISTS bizinfo_is_active_idx ON bizinfo_announcements (is_active);
  `);
  console.log("✅ bizinfo_announcements created");

  await client.end();
  console.log("Done!");
}

createTables().catch((err) => {
  console.error("❌ Failed:", err);
  process.exit(1);
});
