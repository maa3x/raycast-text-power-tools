declare module "voca" {
  const v: {
    camelCase(subject: string): string;
    reverse(subject: string): string;
    latinise(subject: string): string;
    slugify(subject: string): string;
    countWords(subject: string): number;
    countGraphemes(subject: string): number;
  };
  export function camelCase(subject: string): string;
  export function reverse(subject: string): string;
  export function latinise(subject: string): string;
  export function slugify(subject: string): string;
  export function countWords(subject: string): number;
  export function countGraphemes(subject: string): number;
  export default v;
}

declare module "semver-sort" {
  const semverSort: {
    asc(versions: string[]): string[];
    desc(versions: string[]): string[];
  };
  export default semverSort;
}

declare module "ip6addr" {
  export function compare(addr1: string, addr2: string): number;
  export function compareCIDR(cidr1: string, cidr2: string): number;
}

declare module "js-roman-numerals" {
  export default class RomanNumeral {
    constructor(value: number | string);
    toString(): string;
    toInt(): number;
  }
}

declare module "robust-point-in-polygon" {
  export default function classifyPoint(polygon: [number, number][], point: [number, number]): -1 | 0 | 1;
}
