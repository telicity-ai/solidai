import { openaiText } from "@tanstack/ai-openai"

export const model = () => openaiText("gpt-4.1-mini")
