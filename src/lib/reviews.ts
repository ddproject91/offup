export type Sentiment = "good" | "soso" | "bad";

export const SENTIMENT_LABEL: Record<Sentiment, string> = {
  good: "😍 좋았어요",
  soso: "🙂 보통이었어요",
  bad: "😕 아쉬웠어요",
};

export const SENTIMENT_OPTIONS: { value: Sentiment; label: string }[] = [
  { value: "good", label: SENTIMENT_LABEL.good },
  { value: "soso", label: SENTIMENT_LABEL.soso },
  { value: "bad", label: SENTIMENT_LABEL.bad },
];

export interface ReviewRow {
  id: string;
  event_id: string;
  user_id: string;
  sentiment: Sentiment;
  content: string;
  created_at: string;
}

export function fmtReviewDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}
