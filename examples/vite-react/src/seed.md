# How to read a paper

A short note for the team. Saved to `~/notes/reading.md`. Last edited yesterday.

## Why bother with a system

Most people read papers the way they read novels: front to back, every word, hoping the meaning crystallises near the end. It almost never does. After ten pages of dense prose you are tired, the methodology is _only half clear_, and you cannot tell whether the work matters.

The fix is a structured pass, three times through the same paper, each time at a different depth. It feels slower. It is not.

> **_The trick is not to read more papers._** It is to read the right papers, the right number of times.
>
> Adapted from S. Keshav, _How to read a paper_ (2007). Linked at the end.

## The three passes

### First pass: five minutes

Read the **title**, the **abstract**, and the **introduction**. Skim the section and sub-section headings. Glance at the conclusion. Do not read the body.

You are answering five questions:

1. What category of paper is this (measurement, system, theory, survey)?
2. What is it related to? What other work does it cite that you already know?
3. Are the assumptions sound?
4. What is the main contribution?
5. Is it well written?

If the answer to "should I read on" is no, stop. Most papers fail here, and that is fine.

### Second pass: one hour

Read with care, but ignore the proofs. Look at every figure. ~~Skip the related work section~~, actually _do_ read it; you will catch citations you missed.

Mark the parts you do not understand. Write a one-paragraph summary at the end. If you cannot summarise it, you have not understood the second pass yet, and the third pass will not save you.

#### What to write down

A few things, kept short:

- the **claim** in one sentence
- the **method** in one paragraph
- one **figure** worth re-drawing by hand
- the **two citations** you most want to chase

##### Where to keep it

In the same notes folder as the paper. One markdown file per paper, named `{author}-{year}-{slug}.md`.

###### Tagging

Optional. If you do tag, keep the vocabulary closed: `read/first`, `read/second`, `read/done`, `read/skip`. Avoid free-text tags; they rot.

### Third pass: four to five hours

Re-implement the paper. Take every assumption the authors made and ask whether you would have made the same one. Identify what is novel, what is borrowed, and what is missing.

---

## Practical tips

- Print on paper for the first two passes. Annotate freely.
- Keep an `inbox.md` of papers to triage. Cap it at twenty entries.
  - Triage on Friday afternoons. It is a good "tired brain" task.
  - When the cap is hit, _delete_, do not migrate. Migrating is a sunk-cost trap.
- Read with someone else when you can. The second pass benefits from a partner.
- Track citations both directions:
  - **backward**: what does this build on?
  - **forward**: who has cited this since?

A throwaway script helps with the citation graph. A handful of lines of JavaScript over the export from your reference manager:

```js
const refs = JSON.parse(await Deno.readTextFile("library.json"));
const recent = refs
  .toSorted((a, b) => b.year - a.year)
  .slice(0, 10)
  .map((r) => `${r.year} ${r.title}`)
  .join("\n");
console.log(recent);
```

If Python is more your shape, the same idea:

```python
import json
from pathlib import Path

refs = json.loads(Path("library.json").read_text())
for r in sorted(refs, key=lambda r: r["year"], reverse=True)[:10]:
    print(r["year"], r["title"])
```

Or run it as a one-liner from the shell:

```bash
jq '.[] | "\(.year) \(.title)"' library.json | sort -r | head -10
```

## Today

- [x] Skim the _Attention is All You Need_ citations from yesterday's reading
- [x] First-pass three queued papers
- [ ] Write up notes on the **transformer** survey
- [ ] Send the [reading list](https://example.com/papers) to the team
- [ ] Triage the [arXiv inbox](https://arxiv.org)

![Stack of papers on a desk](https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=1200&q=80)

## When you are stuck

If a section is genuinely opaque, do not stop and lose the thread. Mark it with `TODO`, keep moving, and come back after the second pass is done. Rereading with the rest of the paper in your head usually unlocks it.

If it stays opaque, the problem is probably _upstream_: a missing prerequisite, a different field's conventions, or an unfamiliar formalism. Fix that first.

## Tools

The two papers worth bookmarking are [Keshav][keshav] and [Mitzenmacher][mitz]. Both are short. For a quick lookup of any paper's bibliographic data, paste the title into <https://www.semanticscholar.org> or just go straight to https://scholar.google.com.

## References

- S. Keshav. [How to read a paper][keshav]. _ACM SIGCOMM Computer Communication Review_, 2007.
- M. Mitzenmacher. [How to read a research paper][mitz], 2017.

[keshav]: https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf
[mitz]: https://www.eecs.harvard.edu/~michaelm/postscripts/ReadPaper.pdf
