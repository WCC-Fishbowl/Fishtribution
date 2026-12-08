import { FISH_SPECIES } from '../../lib/types/fishSpecies.ts';

export function suggestFish(output: ArrayLike<number>, threshold = 0.25) {
    const anchors = 8400;
    if (output.length !== (4 + FISH_SPECIES.length) * anchors) return null;

    let confidence = threshold;
    let scientificName: string | undefined;
    for (const [index, species] of FISH_SPECIES.entries()) {
        const start = (index + 4) * anchors;
        for (let anchor = start; anchor < start + anchors; anchor++) {
            const score = output[anchor];
            if (Number.isFinite(score) && score > confidence && score <= 1) {
                confidence = score;
                scientificName = species;
            }
        }
    }

    return scientificName ? { scientificName, confidence } : null;
}
