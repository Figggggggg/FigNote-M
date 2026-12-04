"use client";

import { Button, Card } from "@heroui/react";
import { Check } from "lucide-react";
import { useState } from "react";

const BASELINE_CHECKS = [
  "Next.js App Router + TypeScript 严格模式",
  "Tailwind CSS v4 + HeroUI v3（无 Provider、CSS 动效）",
  "Vitest 单测与 Playwright e2e 框架就绪",
] as const;

export function WelcomeCard() {
  const [pressCount, setPressCount] = useState(0);

  return (
    <Card className="w-full">
      <Card.Header>
        <Card.Title>工程底座自检</Card.Title>
        <Card.Description>
          这一页用于验证 SSR、客户端水合与 HeroUI v3 样式都已生效。记事本功能将在下一阶段实现。
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <ul className="flex flex-col gap-2">
          {BASELINE_CHECKS.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-muted">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Card.Content>
      <Card.Footer className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <Button onPress={() => setPressCount((count) => count + 1)}>
          点击验证客户端水合
        </Button>
        <span
          aria-live="polite"
          className="text-sm text-muted"
          data-testid="hydration-counter"
        >
          已点击 {pressCount} 次
        </span>
      </Card.Footer>
    </Card>
  );
}
