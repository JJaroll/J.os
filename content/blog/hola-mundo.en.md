---
title: "Hello, world: how publishing works on the J.OS blog"
date: 2026-12-19
summary: "Sample article. A .md file pushed to the repository shows up on the site by itself, with no admin panel involved."
tags: [example, j.os]
---

This is a **sample article** to try out the J.OS blog.

## How it works

1. You write a `slug.en.md` file with a metadata block at the top.
2. You run `git push` to the main branch.
3. Railway rebuilds the site and the article appears in the *Blog* folder on the desktop.

## A bit of code

```bash
git add content/blog/my-article.en.md
git commit -m "New article"
git push
```

## And a table

| Language | File |
|----------|------|
| Spanish | `my-article.es.md` |
| English | `my-article.en.md` |
| Japanese | `my-article.ja.md` |

> If a translation is missing, the site shows the Spanish version.
