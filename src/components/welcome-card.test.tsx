import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { WelcomeCard } from "./welcome-card";

describe("WelcomeCard", () => {
  it("渲染 HeroUI v3 组件并响应点击（客户端交互可用）", async () => {
    const user = userEvent.setup();
    render(<WelcomeCard />);

    expect(
      screen.getByRole("heading", { name: "工程底座自检" }),
    ).toBeInTheDocument();

    const button = screen.getByRole("button", { name: "点击验证客户端水合" });
    expect(screen.getByTestId("hydration-counter")).toHaveTextContent("已点击 0 次");

    await user.click(button);

    expect(screen.getByTestId("hydration-counter")).toHaveTextContent("已点击 1 次");
  });
});
