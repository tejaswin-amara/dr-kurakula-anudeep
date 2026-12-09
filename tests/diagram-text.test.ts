import { describe, expect, it } from "vitest";
import { lowerKeepingAcronyms } from "../src/components/diagrams/layout";

describe("lowerKeepingAcronyms", () => {
  it("lowercases ordinary words in running text", () => {
    expect(lowerKeepingAcronyms("Linear Regression")).toBe("linear regression");
  });
  it("keeps acronyms, camel-case names and units", () => {
    expect(lowerKeepingAcronyms("EV traction")).toBe("EV traction");
    expect(lowerKeepingAcronyms("LSTM, XGBoost")).toBe("LSTM, XGBoost");
    expect(lowerKeepingAcronyms("Fuzzy-RL coordination")).toBe("fuzzy-RL coordination");
    expect(lowerKeepingAcronyms("caps current at 6 A")).toBe("caps current at 6 A");
    expect(lowerKeepingAcronyms("Q-learning")).toBe("Q-learning");
  });
});
