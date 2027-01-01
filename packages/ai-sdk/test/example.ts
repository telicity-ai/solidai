import { createChat } from "@solidai/ai-sdk"
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai"

export function useConversation() {
  return createChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  })
}
