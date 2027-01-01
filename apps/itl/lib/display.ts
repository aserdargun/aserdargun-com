// Only the presentation layer translates. Fixture keys and exported evidence
// must stay identical in both editions of the publication.
export type Translate = (text: string) => string;
export const original: Translate = (text) => text;
