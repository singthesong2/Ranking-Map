import { useToastStore } from "@/stores/useToastStore";

export class RateLimitError extends Error {
  constructor() {
    super("API 요청 횟수를 초과했습니다.");
    this.name = "RateLimitError";
  }
}

export function throwIfRateLimited(
  response: Response,
  title = "잠시 후 다시 검색해 주세요.",
): void {
  if (response.status !== 429) return;

  const description =
    "짧은 시간 동안 검색 요청이 많아 일시적으로 제한되었습니다. 잠시 후 다시 시도해 주세요.";
  useToastStore.getState().showToast(title, "error", description);
  throw new RateLimitError();
}
