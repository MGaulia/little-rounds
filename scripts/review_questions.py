"""Report potential wording cues for editorial review. No content is modified."""

from difflib import SequenceMatcher

from build import load_catalog


def review():
    catalog = load_catalog()
    cases = [case for bank in catalog["banks"].values() for case in bank] + catalog["puzzles"]
    decisions = cases + catalog["questions"]
    cues = []
    longest_correct = 0
    for item in decisions:
        question = item["followup"]
        lengths = [len(option) for option in question["options"]]
        longest, second, _ = sorted(lengths, reverse=True)
        if longest > second and lengths[question["correct"]] == longest:
            longest_correct += 1
        # Flag conspicuous outliers regardless of which choice is correct.
        if 4 * longest >= 5 * second:
            cues.append(item["id"])

    repeated = []
    for case in cases:
        story = case["question"].rsplit(".", 1)[0].casefold()
        clue = case["clues"][0]["text"].casefold()
        if SequenceMatcher(None, story, clue, autojunk=False).ratio() >= 0.65:
            repeated.append(case["id"])

    print(f"Editorial review of {len(decisions)} decisions. The correct choice was uniquely longest in {longest_correct}.")
    for label, ids in [("One choice at least 25% longer than the next", cues),
                       ("Similar opening and first clue", repeated)]:
        print(f"{label} ({len(ids)})")
        for item_id in sorted(ids):
            print(f"  {item_id}")
    print("Review flagged wording in context. See CONTRIBUTING.md for the item-writing checklist.")


if __name__ == "__main__":
    review()
