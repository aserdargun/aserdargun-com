import type { Page } from '@playwright/test'

export function switchLanguage(page: Page, language: 'en' | 'tr'): Promise<void>
export function lessonChecks(
  code: string,
  title: string,
  source: string,
  experiments: string[],
  firstAnswer: number,
): void
