import {
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { AppProvider } from "./lib/app-state";
import { clearAppState } from "./lib/storage";

describe("app shell", () => {
  beforeEach(async () => {
    await clearAppState();
  });

  it("renders the product name and main navigation", () => {
    render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProvider>
          <App />
        </AppProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("词途")).toBeInTheDocument();
    expect(screen.getAllByText("今日任务").length).toBeGreaterThan(0);
    expect(screen.getAllByText("章节").length).toBeGreaterThan(0);
  });

  it("starts a session when opening the session route", async () => {
    render(
      <MemoryRouter
        initialEntries={["/session"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProvider>
          <App />
        </AppProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText("把英文和中文配成一对")).toBeInTheDocument();
  });

  it("shows the five approved practice modes", () => {
    render(
      <MemoryRouter
        initialEntries={["/practice"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProvider>
          <App />
        </AppProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("词义四选一")).toBeInTheDocument();
    expect(screen.getByText("中英闪配")).toBeInTheDocument();
    expect(screen.getByText("听音辨词")).toBeInTheDocument();
    expect(screen.getByText("例句补词")).toBeInTheDocument();
    expect(screen.getByText("搭配速配")).toBeInTheDocument();
    expect(screen.queryByText("字母补全")).not.toBeInTheDocument();
  });

  it("opens the cloze game from the practice page", async () => {
    render(
      <MemoryRouter
        initialEntries={["/practice"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProvider>
          <App />
        </AppProvider>
      </MemoryRouter>
    );

    const card = screen.getByText("例句补词").closest("article");
    expect(card).not.toBeNull();
    const start = within(card!).getByRole("button", { name: /准备中|开始练习/ });
    await waitFor(() => expect(start).toBeEnabled());
    fireEvent.click(start);

    expect(
      await screen.findByText("选择最合适的词补全句子")
    ).toBeInTheDocument();
  });

  it("opens the collocation game from the practice page", async () => {
    render(
      <MemoryRouter
        initialEntries={["/practice"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProvider>
          <App />
        </AppProvider>
      </MemoryRouter>
    );

    const card = screen.getByText("搭配速配").closest("article");
    expect(card).not.toBeNull();
    const start = within(card!).getByRole("button", { name: /准备中|开始练习/ });
    await waitFor(() => expect(start).toBeEnabled());
    fireEvent.click(start);

    expect(
      await screen.findByText("选择正确、常见的搭配")
    ).toBeInTheDocument();
  });
});
