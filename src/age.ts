/** The youngest age Topset is for. The welcome page, the set-up questions, both legal texts and the website all say the same number, and a test checks that. */
export const MIN_AGE = 16;
/** An age that was typed in before the limit went up is never quietly changed. It just cannot be saved again. */
export const TOO_YOUNG = `Topset is for people aged ${MIN_AGE} and over, so an age under ${MIN_AGE} cannot be used.`;
