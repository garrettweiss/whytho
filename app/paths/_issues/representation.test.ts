import { test } from "node:test";
import assert from "node:assert/strict";
import { represents } from "./representation";

test("City and county selections exclude unrelated districts and cities", () => {
  const county = { state: "CA", county: "Alameda County", city: "" };
  const city = { ...county, city: "Oakland" };
  const mayor = {
    code: "CA",
    office: "Mayor",
    level: "City",
    district: "Oakland",
  };
  assert.ok(represents(mayor, city));
  assert.ok(!represents(mayor, county));
  assert.ok(!represents({ ...mayor, district: "San Francisco" }, city));
  for (const area of [county, city]) {
    assert.ok(
      represents({ ...mayor, office: "U.S. Senator", level: "Congress" }, area),
    );
    assert.ok(
      !represents(
        { ...mayor, code: "OR", office: "Governor", level: "Statewide" },
        area,
      ),
    );
    assert.ok(
      !represents(
        { ...mayor, office: "State Senator", level: "State legislature" },
        area,
      ),
    );
    const house = {
      ...mayor,
      office: "U.S. Representative",
      level: "Congress",
      district: null,
    };
    assert.ok(!represents(house, area));
    assert.ok(represents(house, { ...area, city: "", county: "" }));
    assert.ok(
      represents(
        { ...house, code: "WY" },
        { state: "WY", city: "", county: "Laramie County" },
      ),
    );
  }
});
