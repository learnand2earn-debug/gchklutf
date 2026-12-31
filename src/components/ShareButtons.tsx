"use client";

import React, { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";

interface ShareButtonsProps {
  title: string;
}

function withUtm(baseUrl: string, source: string): string {
  if (!baseUrl) return "";
  try {
    const parsed = new URL(baseUrl);
    parsed.searchParams.set("utm_source", source);
    parsed.searchParams.set("utm_medium", "social");
    return parsed.toString();
  } catch {
    return baseUrl;
  }
}

export function ShareButtons({ title }: ShareButtonsProps) {
  const [url, setUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(window.location.href);
  }, []);

  const t = encodeURIComponent(title);
  const handleCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="share-button">
      <a
        className="sh-telegram"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share ${title} on Telegram`}
        href={`https://t.me/share/url?url=${encodeURIComponent(withUtm(url, "telegram"))}&text=${t}`}
      >
        <svg viewBox="0 0 496 512" aria-hidden="true">
          <path d="M446.7 98.6l-67.6 318.8c-5.1 22.5-18.4 28.1-37.3 17.5l-103-75.9-49.7 47.8c-5.5 5.5-10.1 10.1-20.7 10.1l7.4-104.9 190.9-172.5c8.3-7.4-1.8-11.5-12.9-4.1L117.8 284 16.2 252.2c-22.1-6.9-22.5-22.1 4.6-32.7L418.2 66.4c18.4-6.9 34.5 4.1 28.5 32.2z" />
        </svg>
        <span>Telegram</span>
      </a>
      <a
        className="sh-whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share ${title} on WhatsApp`}
        href={`https://api.whatsapp.com/send?text=${t}%20${encodeURIComponent(withUtm(url, "whatsapp"))}`}
      >
        <svg viewBox="0 0 448 512" aria-hidden="true">
          <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
        </svg>
        <span>WhatsApp</span>
      </a>
      <a
        className="sh-reddit"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share ${title} on Reddit`}
        href={`https://reddit.com/submit?url=${encodeURIComponent(withUtm(url, "reddit"))}&title=${t}`}
      >
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path d="M201.5 305.5c-13.8 0-24.9-11.1-24.9-24.6 0-13.8 11.1-24.9 24.9-24.9 13.6 0 24.6 11.1 24.6 24.9 0 13.6-11.1 24.6-24.6 24.6zM504 256c0 137-111 248-248 248S8 393 8 256 119 8 256 8s248 111 248 248zm-132.3-41.2c-9.4 0-17.7 3.9-23.8 10-22.4-15.5-52.6-25.5-86.1-26.6l17.4-78.3 55.4 12.5c0 13.6 11.1 24.6 24.6 24.6 13.8 0 24.9-11.3 24.9-24.9s-11.1-24.9-24.9-24.9c-9.7 0-18 5.8-22.1 13.8l-61.2-13.6c-3-.8-6.1 1.4-6.9 4.4l-19.1 86.4c-33.2 1.4-63.1 11.3-85.5 26.8-6.1-6.4-14.7-10.2-24.1-10.2-34.9 0-46.3 46.9-14.4 62.8-1.1 5-1.7 10.2-1.7 15.5 0 52.6 59.2 95.2 132 95.2 73.1 0 132.3-42.6 132.3-95.2 0-5.3-.6-10.8-1.9-15.8 31.3-16 19.8-62.5-14.9-62.5zM302.8 331c-18.2 18.2-76.1 17.9-93.6 0-2.2-2.2-6.1-2.2-8.3 0-2.5 2.5-2.5 6.4 0 8.6 22.8 22.8 87.3 22.8 110.2 0 2.5-2.2 2.5-6.1 0-8.6-2.2-2.2-6.1-2.2-8.3 0zm7.7-75c-13.6 0-24.6 11.1-24.6 24.9 0 13.6 11.1 24.6 24.6 24.6 13.8 0 24.9-11.1 24.9-24.6 0-13.8-11-24.9-24.9-24.9z" />
        </svg>
        <span>Reddit</span>
      </a>
      <a
        className="sh-facebook"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share ${title} on Facebook`}
        href={`https://www.facebook.com/sharer.php?u=${encodeURIComponent(withUtm(url, "facebook"))}`}
      >
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z" />
        </svg>
        <span>Facebook</span>
      </a>
      <a
        className="sh-x"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share ${title} on X`}
        href={`https://x.com/intent/tweet?url=${encodeURIComponent(withUtm(url, "x"))}&text=${t}`}
      >
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path d="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z" />
        </svg>
        <span>X</span>
      </a>
      <button
        type="button"
        className="sh-copy"
        onClick={handleCopy}
      >
        <Icon name={copied ? "check" : "content_copy"} />
        <span>{copied ? "Copied" : "Copy Link"}</span>
      </button>
    </div>
  );
}
