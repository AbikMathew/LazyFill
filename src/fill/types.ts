import type { FieldDescriptor } from '~/src/scanner/types';

export type FillResult =
  | { status: 'filled' }
  | { status: 'failed'; reason: string }
  | { status: 'unsupported'; reason: string };

export type FillContext = {
  el: HTMLElement;
  descriptor: FieldDescriptor;
  value: string;
  /** 0-indexed attempt number — used to escalate up the retry ladder. */
  attempt: number;
};
