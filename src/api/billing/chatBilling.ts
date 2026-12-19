import { useMutation, useQueryClient } from "@tanstack/react-query";
import { liveAxios } from "..";
import { usePermittedQuery } from "../usePermittedQuery";
import { showAppToast, showErrorToast } from "@/lib/toast";
import type { AppError } from "@/type/api";
import type {
  ChatBillingPolicy,
  ChatBillingPolicyValues,
} from "@/type/chatBilling";

export const chatBillingQueryKeys = {
  policies: () => ["chat-billing", "policies"] as const,
};

/** 과금 정책 이력. 첫 줄이 현재 정책이다. */
export const useChatBillingPoliciesQuery = () =>
  usePermittedQuery<ChatBillingPolicy[]>("creditPolicy:read", {
    queryKey: chatBillingQueryKeys.policies(),
    queryFn: async () =>
      (await liveAxios.get<ChatBillingPolicy[]>("/billing/chat-policies")).data,
  });

/** 과금 정책 변경. 새 버전을 쌓고 다음 턴부터 적용한다. 모델별 예상 노트도 함께 바뀐다. */
export const useChangeChatBillingPolicyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<void, AppError, ChatBillingPolicyValues & { memo: string }>({
    mutationFn: async (body) => {
      await liveAxios.post("/billing/chat-policies", body);
    },
    onSuccess: () => {
      showAppToast("success", "새 과금 정책을 적용했습니다.");
      queryClient.invalidateQueries({ queryKey: chatBillingQueryKeys.policies() });
      queryClient.invalidateQueries({ queryKey: ["get-ai-model-list"] });
    },
    onError: (error) => showErrorToast(error),
  });
};
