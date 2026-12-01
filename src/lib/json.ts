/** JSON for an inline <script type="application/json"> block: `<` is escaped so data can't close the tag. */
export const safeJson = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c');
