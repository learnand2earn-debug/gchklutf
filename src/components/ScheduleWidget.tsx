"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { ScheduleEntry } from "@/types/anime";

interface ScheduleWidgetProps {
  schedule: Record<string, ScheduleEntry[]>;
}

interface DayOption {
  key: string;
  weekday: string;
  label: string;
}

function buildDaysFrom(baseDate: Date): DayOption[] {
  const days: DayOption[] = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    days.push({
      key: d.toLocaleDateString("en-CA"),
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
      label: d.toLocaleDateString("en-US", { day: "numeric", month: "short" }),
    });
  }
  return days;
}

function cleanScheduleQuery(title: string): string {
  return title
    .replace(/\b(Season\s*\d+|S\d+)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function ScheduleWidget({ schedule }: ScheduleWidgetProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [days, setDays] = useState<DayOption[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");

  useEffect(() => {
    const today = new Date();
    const list = buildDaysFrom(today);
    setDays(list);
    setSelectedDate(list[0]?.key || "");
  }, []);

  const episodes = selectedDate ? schedule[selectedDate] || [] : [];

  return (
    <div className="schedule-card" id="anime-widget">
      <div className="sched-header">
        <button
          className="rail-btn"
          id="sched-left"
          type="button"
          aria-label="Previous dates"
          onClick={() =>
            scrollRef.current?.scrollBy({ left: -240, behavior: "smooth" })
          }
        >
          <Icon name="chevron_left" />
        </button>

        <div className="sched-dates" id="sched-scroll" ref={scrollRef}>
          {days.map((d) => (
            <button
              key={d.key}
              type="button"
              className={`date-item${d.key === selectedDate ? " active" : ""}`}
              data-date={d.key}
              onClick={() => setSelectedDate(d.key)}
            >
              {d.weekday}
              <br />
              {d.label}
            </button>
          ))}
        </div>

        <button
          className="rail-btn"
          id="sched-right"
          type="button"
          aria-label="Next dates"
          onClick={() =>
            scrollRef.current?.scrollBy({ left: 240, behavior: "smooth" })
          }
        >
          <Icon name="chevron_right" />
        </button>
      </div>

      <div id="anime-schedule">
        {episodes.length === 0 ? (
          <div className="no-eps">No episodes scheduled for this date.</div>
        ) : (
          <>
            <div className="sched-note">
              Schedule times are estimates and may shift slightly on release day.
            </div>
            <div className="anime-list">
              {episodes.map((ep, idx) => (
                <Link
                  className="anime-row"
                  key={`${ep.title}-${ep.episode}-${idx}`}
                  href={`/search?q=${encodeURIComponent(cleanScheduleQuery(ep.title))}`}
                >
                  <div className="anime-title">{ep.title}</div>
                  <span className="anime-btn">Episode {ep.episode}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
