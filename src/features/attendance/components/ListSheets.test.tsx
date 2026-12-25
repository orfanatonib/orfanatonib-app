import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DayPickerFieldProps } from "@/components/common/DayPickerField";
import { getHierarchicalSheets } from "../api";
import ListSheets from "./ListSheets";

vi.mock("../api", () => ({
  getHierarchicalSheets: vi.fn(),
}));

vi.mock("@/components/common/DayPickerField", () => ({
  default: ({
    label,
    value,
    onChange,
    testId,
    helperText,
  }: DayPickerFieldProps) => (
    <div>
      <label htmlFor={testId ?? label}>{label}</label>
      <input
        id={testId ?? label}
        data-testid={testId}
        placeholder="DD/MM/AAAA"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {helperText ? <span>{helperText}</span> : null}
    </div>
  ),
}));

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getHierarchicalSheets).mockResolvedValue([]);
});

describe("ListSheets date filter behavior", () => {
  it("opens without any default start or end date filter and clears applied dates on reset", async () => {
    render(
      <MemoryRouter>
        <ListSheets />
      </MemoryRouter>,
    );

    await waitFor(() => expect(getHierarchicalSheets).toHaveBeenCalledWith({}));

    const startInput = screen.getByLabelText("De") as HTMLInputElement;
    const endInput = screen.getByLabelText("Até") as HTMLInputElement;
    const clearFiltersBtn = screen.getByTestId(
      "attendance-history-toolbar-clear-filters",
    );

    expect(startInput.value).toBe("");
    expect(endInput.value).toBe("");
    expect(startInput.placeholder).toBe("DD/MM/AAAA");
    expect(clearFiltersBtn).toBeDisabled();

    fireEvent.change(startInput, { target: { value: "2026-11-20" } });
    fireEvent.change(endInput, { target: { value: "2026-11-01" } });
    expect(
      screen.getByText("A data final deve ser igual ou posterior à inicial."),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("attendance-history-apply-period"),
    ).toBeDisabled();

    fireEvent.change(startInput, { target: { value: "2026-11-01" } });
    fireEvent.change(endInput, { target: { value: "2026-11-30" } });
    fireEvent.click(screen.getByTestId("attendance-history-apply-period"));

    await waitFor(() =>
      expect(getHierarchicalSheets).toHaveBeenLastCalledWith({
        startDate: "2026-11-01",
        endDate: "2026-11-30",
      }),
    );
    expect(clearFiltersBtn).toBeEnabled();

    fireEvent.click(clearFiltersBtn);

    await waitFor(() =>
      expect(getHierarchicalSheets).toHaveBeenLastCalledWith({}),
    );
    expect(startInput.value).toBe("");
    expect(endInput.value).toBe("");
    expect(clearFiltersBtn).toBeDisabled();
  });
});
