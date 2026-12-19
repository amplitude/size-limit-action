import SizeLimit from "./SizeLimit";

describe("SizeLimit", () => {
  const down = " ${\\color{limegreen}⬇️}$ ";
  const up = " ${\\color{orangered}⬆️}$ ";

  test("should parse size-limit output", () => {
    const limit = new SizeLimit();
    const output = JSON.stringify([
      {
        name: "dist/index.js",
        passed: true,
        size: "110894",
        running: "0.10210999999999999",
        loading: "2.1658984375"
      }
    ]);

    expect(limit.parseResults(output)).toEqual({
      "dist/index.js": {
        name: "dist/index.js",
        loading: 2.1658984375,
        running: 0.10210999999999999,
        size: 110894,
        total: 2.2680084375000003
      }
    });
  });

  test("should parse size-limit without times output", () => {
    const limit = new SizeLimit();
    const output = JSON.stringify([
      {
        name: "dist/index.js",
        passed: true,
        size: "110894"
      }
    ]);

    expect(limit.parseResults(output)).toEqual({
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    });
  });

  test("omits the load column for size-only JSON", () => {
    const limit = new SizeLimit();
    const results = limit.parseResults('[{"name":"app","size":1024}]');
    expect(limit.formatResults(results, results)).toEqual([
      ["Bundle", "Gzip Size"],
      ["app", "`1 KB` -> `1 KB` (0%)"]
    ]);
  });

  test("shows only available load times and comparisons in mixed results", () => {
    const limit = new SizeLimit();
    const base = limit.parseResults(
      '[{"name":"app","size":1024},{"name":"lib","size":1024,"loading":0.1}]'
    );
    const current = limit.parseResults(
      '[{"name":"app","size":1024,"loading":0},{"name":"lib","size":1024,"loading":0.1},{"name":"other","size":1024}]'
    );
    expect(limit.formatResults(base, current).map(row => row[2])).toEqual([
      "3G Load Time",
      "0 ms",
      "100 ms (0%)",
      "—"
    ]);
  });

  test("should format size-limit results", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894,
        running: 0.10210999999999999,
        loading: 2.1658984375,
        total: 2.2680084375000003
      }
    };
    const current = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 100894,
        running: 0.20210999999999999,
        loading: 2.5658984375,
        total: 2.7680084375000003
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      SizeLimit.TIME_RESULTS_HEADER,
      [
        "dist/index.js",
        `98.53 KB (${down}-9.02%)`,
        `2.6 s (${up}18.47%)`,
        `203 ms (${up}97.94%)`,
        "2.8 s"
      ]
    ]);
  });

  test("should format size-limit without times results", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    };
    const current = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 100894
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      ["Bundle", "Gzip Size"],
      ["dist/index.js", `\`108.29 KB\` -> \`98.53 KB\` (${down}-9.02%)`]
    ]);
  });

  test("should format size-limit with new section", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    };
    const current = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 100894
      },
      "dist/new.js": {
        name: "dist/new.js",
        size: 100894
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      ["Bundle", "Gzip Size"],
      ["dist/index.js", `\`108.29 KB\` -> \`98.53 KB\` (${down}-9.02%)`],
      ["dist/new.js", `\`0 B\` -> \`98.53 KB\` (${up}100%)`]
    ]);
  });

  test("should format size-limit with deleted section", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    };
    const current = {
      "dist/new.js": {
        name: "dist/new.js",
        size: 100894
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      ["Bundle", "Gzip Size"],
      ["dist/index.js", `\`108.29 KB\` -> \`0 B\` (${down}-100%)`],
      ["dist/new.js", `\`0 B\` -> \`98.53 KB\` (${up}100%)`]
    ]);
  });
});
