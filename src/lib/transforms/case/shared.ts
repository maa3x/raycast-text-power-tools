import { splitIntoWords } from "../../text";

export function splitWords(input: string): string[] {
  return splitIntoWords(input, /[^\p{L}\p{N}]+/gu);
}

export function splitWordsPreservePunctuation(input: string): string[] {
  return splitIntoWords(input, /[^\p{L}\p{P}\p{N}]+/gu);
}
