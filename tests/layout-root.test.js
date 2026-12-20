const assert = require("node:assert/strict");
const test = require("node:test");

const { loadContentRuntime } = require("./helpers/content-runtime.js");

loadContentRuntime();
const { UiControl } = global.__bibililiControls;

class CountingTextElement {
  constructor() {
    this.text = "";
    this.writes = 0;
  }

  get textContent() {
    return this.text;
  }

  set textContent(value) {
    this.text = String(value);
    this.writes += 1;
  }
}

test("UiControl.setText keeps identical text across passes", () => {
  const element = new CountingTextElement();

  UiControl.setText(element, "same title");
  UiControl.setText(element, "same title");

  assert.equal(element.writes, 1);
});

test("UiControl.setText writes changed text", () => {
  const element = new CountingTextElement();

  UiControl.setText(element, "first");
  UiControl.setText(element, "second");

  assert.equal(element.textContent, "second");
  assert.equal(element.writes, 2);
});

test("UiControl.setText tolerates a missing element", () => {
  assert.doesNotThrow(() => UiControl.setText(null, "text"));
});
