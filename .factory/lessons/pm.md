# Lessons: PM

Format: factory-roles/protocol/lesson.md. Newest at the bottom.

## L-2026-12-07-01
- role: pm
- scope: candidate
- trigger: self
- evidence: runs/2026-12-07-pm-4.md
- rule: Before writing acceptance criteria that test "a sample text" or "a list of cases", commit that fixture under .factory/fixtures/ and name it in the criteria.
- why: The brief's "600-word text" and "emoji render correctly" criteria couldn't be checked until a fixed input existed; the M1 criteria depend on the fixtures.
