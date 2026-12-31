"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { AnimeComment } from "@/types/anime";

interface CommentsSectionProps {
  comments: AnimeComment[];
}

function formatTimeAgo(iso: string, nowMs: number | null): string {
  const t = Date.parse(iso);
  if (!t || nowMs === null) return iso ? iso.slice(0, 10) : "";
  const diff = Math.max(0, nowMs - t) / 1000;
  const yrs = Math.floor(diff / 31536000);
  if (yrs >= 2) return `${yrs} years ago`;
  const mos = Math.floor(diff / 2592000);
  if (mos >= 1) return mos === 1 ? "1 month ago" : `${mos} months ago`;
  const days = Math.floor(diff / 86400);
  if (days >= 1) return days === 1 ? "1 day ago" : `${days} days ago`;
  return "recently";
}

export function CommentsSection({ comments }: CommentsSectionProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const { roots, childrenOf } = useMemo(() => {
    const byId = new Map<string, AnimeComment>();
    const rootList: AnimeComment[] = [];
    const childMap = new Map<string, AnimeComment[]>();

    for (const c of comments) {
      byId.set(String(c.id), c);
    }
    for (const c of comments) {
      const parentKey = c.parent ? String(c.parent) : "";
      if (parentKey && byId.has(parentKey)) {
        const list = childMap.get(parentKey) || [];
        list.push(c);
        childMap.set(parentKey, list);
      } else {
        rootList.push(c);
      }
    }
    return { roots: rootList, childrenOf: childMap };
  }, [comments]);

  if (!comments || comments.length === 0) return null;

  const renderComment = (c: AnimeComment, parentAuthor: string) => {
    const kids = childrenOf.get(String(c.id)) || [];
    return (
      <li className="comment-item" key={String(c.id)}>
        <div className="comment-card">
          <img loading="lazy" decoding="async" width={38} height={38} src="/assets/img/avatar-nox.svg" alt="" />
          <div className="comment-body">
            <div className="comment-meta-row">
              <strong>{c.author}</strong>
              <span className="ago">{formatTimeAgo(c.date, nowMs)}</span>
            </div>
            <div className="comment-text">
              {parentAuthor ? (
                <span className="comment-mention">@{parentAuthor}</span>
              ) : null}
              {c.text}
            </div>
          </div>
        </div>
        {kids.length > 0 ? (
          <ol className="comment-children">
            {kids.map((k) => renderComment(k, c.author))}
          </ol>
        ) : null}
      </li>
    );
  };

  return (
    <section className="panel-box" id="comments-panel">
      <div id="d-comments-wrap">
        <div className="comments-count-bar">
          <span className="sec-bar" />
          <h2>Community Comments ({comments.length})</h2>
        </div>
        <ol className="comment-list">
          {roots.map((r) => renderComment(r, ""))}
        </ol>
      </div>
    </section>
  );
}
