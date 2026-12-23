import assert from "node:assert/strict";
import test from "node:test";
import { saysDose, splitMeal } from "./meal.ts";

const meal = (s: string) => splitMeal(s).filter((b) => b.meal).map((b) => b.text);

test("meals: found in all three languages, and the words never change", () => {
  const all: [string, string[]][] = [
    ["500 mg with breakfast and with dinner", ["with breakfast and with dinner"]],
    ["1 tablet (500 mg), morning and evening with meals", ["with meals"]],
    ["1 viên (500 mg), sáng và tối cùng bữa ăn", ["cùng bữa ăn"]],
    ["1 viên, sau bữa sáng và bữa tối", ["sau bữa sáng và bữa tối"]],
    ["500 mg, con el desayuno y con la cena", ["con el desayuno y con la cena"]],
    ["1 tableta antes de las comidas", ["antes de las comidas"]],
    ["5 mg once a day", []],
  ];
  for (const [s, want] of all) {
    assert.deepEqual(meal(s), want, s);
    assert.equal(splitMeal(s).map((b) => b.text).join(""), s);
  }
});

test("meals: a sentence that says not to is never made to stand out", () => {
  for (const s of ["Do not take 0.5 mg with food", "Không uống cùng bữa ăn", "No tome con comida", "Take with or without food"]) assert.deepEqual(meal(s), [], s);
  assert.deepEqual(meal("Do not skip a dose. Take 1 tablet with food"), ["with food"]);
});

test("meals: a summary marks them only in a sentence about a dose", () => {
  assert.ok(saysDose("metformin increased to 500 mg twice a day with meals"));
  assert.ok(!saysDose("Walk 20 minutes after dinner"));
});
