// @ts-ignore
import bytes from "bytes";

export interface IResult {
  name: string;
  size: number;
  running?: number;
  loading?: number;
  total?: number;
}

const EmptyResult: IResult = {
  name: "-",
  size: 0
};

function color(color: "orangered" | "limegreen", input: string): string {
  return " ${\\color{" + color + "}" + input + "}$ ";
}

class SizeLimit {
  static SIZE_RESULTS_HEADER = ["Bundle", "Gzip Size"];

  static TIME_RESULTS_HEADER = [
    "Path",
    "Size",
    "Loading time (3g)",
    "Running time (snapdragon)",
    "Total time"
  ];

  private formatBytes(size: number): string {
    return bytes.format(size, { unitSeparator: " " });
  }

  private formatTime(seconds: number): string {
    if (seconds >= 1) {
      return `${Math.ceil(seconds * 10) / 10} s`;
    }

    return `${Math.ceil(seconds * 1000)} ms`;
  }

  private formatChange(base: number = 0, current: number = 0): string {
    const minus = color("limegreen", "⬇️");
    const plus = color("orangered", "⬆️");

    if (base === 0) {
      return `${plus}100%`;
    }

    const value = ((current - base) / base) * 100;
    const formatted =
      (Math.sign(value) * Math.ceil(Math.abs(value) * 100)) / 100;

    if (value > 0) {
      return `${plus}${formatted}%`;
    }

    if (value === 0) {
      return `${formatted}%`;
    }

    return `${minus}${formatted}%`;
  }

  private formatLine(value: string, change: string) {
    return `${value} (${change})`;
  }

  private formatTimeChange(base?: number, current?: number): string {
    if (current === undefined) return "—";
    const value = this.formatTime(current);
    return base === undefined
      ? value
      : this.formatLine(value, this.formatChange(base, current));
  }

  private formatSizeResult(
    name: string,
    base: IResult,
    current: IResult,
    showLoading: boolean
  ): Array<string> {
    const was = this.formatBytes(base.size);
    const now = this.formatBytes(current.size);
    const change = this.formatChange(base.size, current.size);

    const row = [name, `\`${was}\` -> \`${now}\` (${change})`];
    if (showLoading) {
      row.push(this.formatTimeChange(base.loading, current.loading));
    }
    return row;
  }

  private formatTimeResult(
    name: string,
    base: IResult,
    current: IResult
  ): Array<string> {
    return [
      name,
      this.formatLine(
        this.formatBytes(current.size),
        this.formatChange(base.size, current.size)
      ),
      this.formatTimeChange(base.loading, current.loading),
      this.formatTimeChange(base.running, current.running),
      current.total === undefined ? "—" : this.formatTime(current.total)
    ];
  }

  parseResults(output: string): Record<string, IResult> {
    const begin = output.indexOf("[");
    const end = output.lastIndexOf("]");
    const results = JSON.parse(output.slice(begin, end + 1));

    return results.reduce(
      (current: { [name: string]: IResult }, result: any) => {
        const entry: IResult = { name: result.name, size: +result.size };
        if (result.loading != null && Number.isFinite(+result.loading)) {
          entry.loading = +result.loading;
          if (result.running != null && Number.isFinite(+result.running)) {
            entry.running = +result.running;
            entry.total = entry.loading + entry.running;
          }
        }
        return { ...current, [entry.name]: entry };
      },
      {}
    );
  }

  formatResults(
    base: { [name: string]: IResult },
    current: { [name: string]: IResult }
  ): Array<Array<string>> {
    const names = [...new Set([...Object.keys(base), ...Object.keys(current)])];
    const results = Object.values(current);
    const fullTiming =
      results.length > 0 && results.every(result => result.total !== undefined);
    const showLoading = results.some(result => result.loading != null);
    const header = fullTiming
      ? SizeLimit.TIME_RESULTS_HEADER
      : showLoading
      ? [...SizeLimit.SIZE_RESULTS_HEADER, "3G Load Time"]
      : SizeLimit.SIZE_RESULTS_HEADER;
    const fields = names.map((name: string) => {
      const baseResult = base[name] || EmptyResult;
      const currentResult = current[name] || EmptyResult;

      if (!fullTiming) {
        return this.formatSizeResult(
          name,
          baseResult,
          currentResult,
          showLoading
        );
      }
      return this.formatTimeResult(name, baseResult, currentResult);
    });

    return [header, ...fields];
  }
}
export default SizeLimit;
