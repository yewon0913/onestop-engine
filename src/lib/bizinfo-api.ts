// 기업마당 Open API 클라이언트

export interface BizinfoItem {
  pblancId: string;
  pblancNm: string;
  jrsdInsttNm: string;
  excInsttNm: string;
  rcptInsttNm: string;
  creatPnttm: string;
  bsnsSumryCn: string;
  rceptBeginDe: string;
  rceptEndDe: string;
  pblancUrl: string;
  hashtag: string;
  areaNm: string;
}

export interface BizinfoResponse {
  jsonArray: BizinfoItem[];
  totalCnt: number; // -1 = unknown (RSS without totCnt)
}

export interface BizinfoParams {
  pageUnit?: number;
  pageIndex?: number;
  hashtag?: string;
  areaCd?: string;
  keyword?: string;
  startDate?: string;
  endDate?: string;
}

const API_URL = "https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do";
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

function getApiKey(): string {
  const key = process.env.BIZINFO_API_KEY;
  if (!key || key === "인증키_여기에_입력") {
    throw new Error("BIZINFO_API_KEY 환경변수가 설정되지 않았습니다.");
  }
  return key;
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// XML에서 totCnt 추출
function parseTotCnt(xml: string): number {
  const m = xml.match(/<totCnt>(\d+)<\/totCnt>/);
  return m ? parseInt(m[1], 10) : -1;
}

// XML(RSS) 응답에서 item 추출
function parseRssItems(xml: string): BizinfoItem[] {
  const items: BizinfoItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const get = (tag: string): string => {
      const m = block.match(
        new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?(.*?)(?:\\]\\]>)?<\\/${tag}>`),
      );
      return m ? m[1].trim() : "";
    };

    items.push({
      pblancId: get("pblancId") || get("guid") || `rss-${items.length}`,
      pblancNm: get("title") || get("pblancNm"),
      jrsdInsttNm: get("jrsdInsttNm"),
      excInsttNm: get("excInsttNm"),
      rcptInsttNm: get("rcptInsttNm"),
      creatPnttm: get("creatPnttm") || get("pubDate"),
      bsnsSumryCn: get("bsnsSumryCn") || get("description"),
      rceptBeginDe: get("rceptBeginDe"),
      rceptEndDe: get("rceptEndDe"),
      pblancUrl: get("pblancUrl") || get("link"),
      hashtag: get("hashtag") || get("category"),
      areaNm: get("areaNm"),
    });
  }

  return items;
}

export async function fetchBizinfoList(
  params: BizinfoParams = {},
): Promise<BizinfoResponse> {
  const apiKey = getApiKey();
  const query = new URLSearchParams({
    crtfcKey: apiKey,
    dataFmt: "json",
    pageUnit: String(Math.min(params.pageUnit ?? 500, 500)),
    pageIndex: String(params.pageIndex ?? 1),
  });

  if (params.hashtag) query.set("hashtag", params.hashtag);
  if (params.areaCd) query.set("areaCd", params.areaCd);
  if (params.keyword) query.set("keyword", params.keyword);
  if (params.startDate) query.set("startDate", params.startDate);
  if (params.endDate) query.set("endDate", params.endDate);

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(`${API_URL}?${query.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      const text = await res.text();

      // JSON 응답
      if (text.trim().startsWith("{") || text.trim().startsWith("[")) {
        const data = JSON.parse(text);
        const jsonArray: BizinfoItem[] = data.jsonArray ?? data ?? [];
        const totalCnt: number = data.totalCnt ?? jsonArray.length;
        return { jsonArray, totalCnt };
      }

      // XML(RSS) 응답
      const totalCnt = parseTotCnt(text);
      const items = parseRssItems(text);
      return { jsonArray: items, totalCnt };
    } catch (err) {
      lastError = err as Error;
      console.error(
        `[bizinfo] 시도 ${attempt}/${MAX_RETRIES} 실패:`,
        lastError.message,
      );
      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY * attempt);
      }
    }
  }

  throw new Error(
    `[bizinfo] ${MAX_RETRIES}회 시도 후 실패: ${lastError?.message}`,
  );
}

export async function fetchAllBizinfo(
  hashtag?: string,
): Promise<BizinfoItem[]> {
  const allItems: BizinfoItem[] = [];
  let pageIndex = 1;
  const pageUnit = 500;
  let totalPages = 0;

  console.log(
    `[bizinfo] 전체 수집 시작${hashtag ? ` (hashtag: ${hashtag})` : ""}`,
  );

  // 첫 요청으로 totCnt 확인
  const first = await fetchBizinfoList({ pageIndex, pageUnit, hashtag });
  allItems.push(...first.jsonArray);

  if (first.totalCnt > 0) {
    totalPages = Math.ceil(first.totalCnt / pageUnit);
    console.log(
      `[bizinfo] 전체 ${first.totalCnt}건, ${totalPages}페이지 수집 예정`,
    );
    console.log(
      `[bizinfo] 페이지 1/${totalPages} 수집 완료 (${allItems.length}/${first.totalCnt}건)`,
    );
  } else {
    console.log(
      `[bizinfo] 페이지 1: ${first.jsonArray.length}건 (전체 건수 미확인, 순차 수집)`,
    );
  }

  // 첫 페이지가 pageUnit 미만이면 끝
  if (first.jsonArray.length < pageUnit) {
    console.log(`[bizinfo] 수집 완료: 총 ${allItems.length}건`);
    return allItems;
  }

  // 나머지 페이지 순회
  pageIndex++;
  while (true) {
    await sleep(1000); // 서버 부하 방지 1초 딜레이

    const res = await fetchBizinfoList({ pageIndex, pageUnit, hashtag });
    allItems.push(...res.jsonArray);

    if (totalPages > 0) {
      console.log(
        `[bizinfo] 페이지 ${pageIndex}/${totalPages} 수집 중... (${allItems.length}/${first.totalCnt}건)`,
      );
    } else {
      console.log(
        `[bizinfo] 페이지 ${pageIndex}: ${res.jsonArray.length}건 (누적 ${allItems.length}건)`,
      );
    }

    // 종료 조건
    if (res.jsonArray.length === 0 || res.jsonArray.length < pageUnit) break;
    if (first.totalCnt > 0 && allItems.length >= first.totalCnt) break;

    pageIndex++;
  }

  console.log(`[bizinfo] 수집 완료: 총 ${allItems.length}건`);
  return allItems;
}
