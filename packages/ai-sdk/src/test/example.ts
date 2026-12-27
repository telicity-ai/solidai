import { createChat } from "@solidual/ai-sdk"
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai"

export function useConversation() {
  return createChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  })
}
