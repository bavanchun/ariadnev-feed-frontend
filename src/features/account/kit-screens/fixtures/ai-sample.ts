/**
 * Documentation for /kit: the five AI providers the approved design shows its member, with the
 * keys masked as the design masks them, reproduced so the screen can be compared with it. Product
 * code never imports this file.
 */
import type { AiView } from "../../model";

export const sampleAi: AiView = {
	providers: [
		{
			id: "anthropic",
			name: "Anthropic",
			configured: true,
			status: "verified",
			keyMasked:
				"sk-ant-\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022Q2fA",
			model: "Claude Sonnet",
			lastVerifiedAt: "2026-11-22T12:30:00+07:00",
			baseUrl: null,
			isDefault: true,
			lastError: null,
			keyPrefix: "sk-ant-",
			models: ["Claude Sonnet", "Claude Haiku", "Claude Opus"],
		},
		{
			id: "openai",
			name: "OpenAI",
			configured: true,
			status: "invalid",
			keyMasked:
				"sk-\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022Lk3p",
			model: "GPT-4.1 mini",
			lastVerifiedAt: "2026-11-20T08:30:00+07:00",
			baseUrl: null,
			isDefault: false,
			lastError: "401 Unauthorized",
			keyPrefix: "sk-",
			models: ["GPT-4.1 mini", "GPT-4.1"],
		},
		{
			id: "gemini",
			name: "Google Gemini",
			configured: false,
			status: "not-set",
			keyMasked: null,
			model: null,
			lastVerifiedAt: null,
			baseUrl: null,
			isDefault: false,
			lastError: null,
			keyPrefix: "AIza",
			models: ["Gemini Flash", "Gemini Pro"],
		},
		{
			id: "openrouter",
			name: "OpenRouter",
			configured: false,
			status: "not-set",
			keyMasked: null,
			model: null,
			lastVerifiedAt: null,
			baseUrl: null,
			isDefault: false,
			lastError: null,
			keyPrefix: "sk-or-",
			models: [],
		},
		{
			id: "openai-compatible",
			name: "OpenAI-compatible",
			configured: true,
			status: "verified",
			keyMasked:
				"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022a9c1",
			model: "llama3.1:8b",
			lastVerifiedAt: "2026-11-23T05:30:00+07:00",
			baseUrl: "https://llm.homelab.example.com/v1",
			isDefault: false,
			lastError: null,
			keyPrefix: "",
			models: [],
		},
	],
	features: { summaries: "default", explain: "default", digestqa: "off" },
};
