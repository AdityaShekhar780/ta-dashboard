'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';

const nf = new Intl.NumberFormat('en-IN');
const fmt = (n) => (n === '—' || n === '-' ? '—' : nf.format(Number(n) || 0));
const norm = (s) => String(s ?? '').trim().toLowerCase();

function formatInrShort(val) {
  const n = Number(val || 0);
  if (!isFinite(n) || n === 0) return '₹0';
  const abs = Math.abs(n);
  if (abs >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function formatInrFull(val) {
  const n = Math.round(Number(val || 0));
  if (!isFinite(n) || n === 0) return '₹0';
  return `₹${n.toLocaleString('en-IN')}`;
}

const UNIT_META = {
  overall: { key: 'overall', label: 'Overall', title: 'Overall (Masters’ Union & TETR)' },
  mu: { key: 'mu', label: 'Masters’ Union', title: 'Masters’ Union' },
  tetr: { key: 'tetr', label: 'TETR', title: 'TETR' },
};

const METRIC_LABELS = {
  yetToOffer: 'Yet to Offer',
  offered: 'Offered',
  joined: 'Joined (Current Month)',
  momOffered: 'Offered (Monthly)',
  momJoined: 'Joined (Monthly)',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const REC_CHANNEL_OPTIONS = [
  { key: 'all', label: 'Overall (All Channels)' },
  { key: 'internalGroup', label: 'Internal (Internal, Careers Page, Campus)' },
  { key: 'employeeReferral', label: 'Employee Referral' },
  { key: 'businessReference', label: 'Business Reference' },
  { key: 'external', label: 'External' },
];

const FUNNEL_STAGE_GROUPS = [
  {
    stage: 'TA Round',
    rows: [
      { key: 'tof', label: 'ToF' },
      { key: 'taShortlist', label: 'TA Shortlist' },
      { key: 'resumeShortlist', label: 'Resume Shortlist' },
    ],
  },
  {
    stage: '1st Round',
    rows: [
      { key: 'r1Tof', label: 'R1 Interview ToF' },
      { key: 'r1Shortlist', label: 'R1 Shortlist' },
      { key: 'r1Reject', label: 'R1 Reject' },
      { key: 'r1NotRated', label: 'R1 Not Rated' },
    ],
  },
  {
    stage: '2nd Round',
    rows: [
      { key: 'r2Tof', label: 'R2 Interview ToF' },
      { key: 'r2Shortlist', label: 'R2 Shortlist' },
      { key: 'r2Reject', label: 'R2 Reject' },
      { key: 'r2NotRated', label: 'R2 Not Rated' },
    ],
  },
  {
    stage: '3rd Round',
    rows: [
      { key: 'r3Tof', label: 'R3 Interview ToF' },
      { key: 'r3Shortlist', label: 'R3 Shortlist' },
      { key: 'r3Reject', label: 'R3 Reject' },
      { key: 'r3NotRated', label: 'R3 Not Rated' },
    ],
  },
  {
    stage: 'Offers',
    rows: [
      { key: 'offered', label: 'Offered' },
      { key: 'offeredCurrentJoining', label: 'Offered (Current month Joining)' },
    ],
  },
  {
    stage: 'Joining Stage',
    rows: [
      { key: 'joined', label: 'Joined' },
      { key: 'offerDrop', label: 'Offer Drop' },
    ],
  },
];

const BIFURCATION_GROUPS = [
  {
    headerBanner: 'Joining Bifurcation',
    stage: 'Channel',
    showNonInternalPctRow: true,
    rows: [
      { key: 'chInternal', label: 'Internal' },
      { key: 'chCampus', label: 'Campus' },
      { key: 'chEmpReferral', label: 'Employee Referral' },
      { key: 'chBusReference', label: 'Business Reference' },
      { key: 'chExternal', label: 'External' },
    ],
  },
  {
    headerBanner: 'Internal',
    stage: 'Source',
    rows: [
      { key: 'srcNaukri', label: 'Naukri' },
      { key: 'srcLinkedin', label: 'LinkedIn' },
      { key: 'srcIndeed', label: 'Indeed' },
      { key: 'srcOthers', label: 'Others' },
    ],
  },
  {
    stage: 'Employment Type',
    rows: [
      { key: 'empFulltime', label: 'Fulltime' },
      { key: 'empContract', label: 'Contract' },
      { key: 'empIntern', label: 'Intern' },
    ],
  },
  {
    stage: 'Category',
    rows: [
      { key: 'catA', label: 'A' },
      { key: 'catB', label: 'B' },
      { key: 'catC', label: 'C' },
    ],
  },
];

const ALL_FUNNEL_KEYS = [
  ...FUNNEL_STAGE_GROUPS.flatMap((g) => g.rows.map((r) => r.key)),
  ...BIFURCATION_GROUPS.flatMap((g) => g.rows.map((r) => r.key)),
];

function formatYearMonth(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  if (!m) return ym;
  const yr = m[1].slice(2);
  const idx = parseInt(m[2], 10) - 1;
  return `${MONTH_NAMES[idx] || m[2]} '${yr}`;
}

function formatMonthDash(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  if (!m) return ym;
  const yr = m[1].slice(2);
  const idx = parseInt(m[2], 10) - 1;
  return `${MONTH_NAMES[idx] || m[2]}-${yr}`;
}

function generateMonthSequence(startYm, endYm) {
  const out = [];
  const m1 = /^(\d{4})-(\d{2})$/.exec(startYm);
  const m2 = /^(\d{4})-(\d{2})$/.exec(endYm);
  if (!m1 || !m2) return out;
  let y = parseInt(m1[1], 10);
  let m = parseInt(m1[2], 10);
  const ey = parseInt(m2[1], 10);
  const em = parseInt(m2[2], 10);
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

function sumManpower(bus) {
  const out = {
    openRoles: 0,
    needToClose: 0,
    closedRoles: 0,
    total: 0,
    adHoc: 0,
    monthlyApproved: 0,
    lastMonthCf: 0,
    yetToOffer: 0,
    offered: 0,
    joined: 0,
    pending: 0,
    pendingOnTrack: 0,
    pendingDelayed: 0,
    pendingCritical: 0,
    cvLess5Count: 0,
    replacement: 0,
  };
  for (const b of bus) {
    for (const k of Object.keys(out)) {
      out[k] += b.manpower?.[k] || 0;
    }
  }
  return out;
}

const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

function toIsoDateStr(raw) {
  const s = String(raw ?? '').trim();
  if (!s || s === '—' || s === '-') return null;

  let m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    const day = m[1].padStart(2, '0');
    const month = m[2].padStart(2, '0');
    const year = m[3];
    return `${year}-${month}-${day}`;
  }

  m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) {
    const year = m[1];
    const month = m[2].padStart(2, '0');
    const day = m[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const mo = String(parsed.getMonth() + 1).padStart(2, '0');
    const da = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${mo}-${da}`;
  }

  return null;
}

function isJoinedThisMonth(dateStr) {
  const iso = toIsoDateStr(dateStr);
  if (!iso) return false;
  const today = todayIST();
  const currentYearMonth = today.slice(0, 7);
  return iso.slice(0, 7) === currentYearMonth && iso <= today;
}

function normalizeCandidateChannelGroup(rawChannel) {
  const low = norm(rawChannel);
  if (!low || low === '—' || low === '-') return 'external';
  if (low.includes('internal') || low.includes('campus') || low.includes('career')) return 'internalGroup';
  if (low.includes('employee') || low.includes('referral')) return 'employeeReferral';
  if (low.includes('business') || low.includes('refrence') || low.includes('reference')) return 'businessReference';
  return 'external';
}

function recruiterNamesMatch(candRec, targetRec) {
  const a = norm(candRec).replace(/\s*\([^)]*\)\s*$/, '');
  const b = norm(targetRec).replace(/\s*\([^)]*\)\s*$/, '');
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

function matchesMetric(candidate, metricType) {
  if (metricType === 'momOffered' || metricType === 'momJoined') {
    return true;
  }

  const finalStat = norm(candidate.finalStatus);
  const rawStat = norm(candidate.status);
  const preStat = norm(candidate.preOfferStatus);
  const effectiveStat = finalStat || rawStat;

  if (metricType === 'joined') {
    const isJoinedStatus =
      effectiveStat.includes('join') ||
      effectiveStat.includes('activated') ||
      effectiveStat === 'active' ||
      rawStat.includes('activated');
    if (!isJoinedStatus) return false;
    return isJoinedThisMonth(candidate.joiningDate);
  }

  if (metricType === 'offered') {
    if (finalStat) {
      return (
        finalStat.includes('offer') &&
        !finalStat.includes('yet to offer') &&
        !finalStat.includes('pending for offer') &&
        !finalStat.includes('make offer') &&
        !finalStat.includes('join') &&
        !finalStat.includes('reject') &&
        !finalStat.includes('drop') &&
        !finalStat.includes('withdraw') &&
        !finalStat.includes('expir')
      );
    }
    return (
      (rawStat.includes('offer') || rawStat.includes('pending list')) &&
      !rawStat.includes('yet to offer') &&
      !rawStat.includes('pending for offer') &&
      !rawStat.includes('make offer') &&
      !rawStat.includes('join') &&
      !rawStat.includes('activated') &&
      !rawStat.includes('reject') &&
      !rawStat.includes('drop') &&
      !rawStat.includes('withdraw') &&
      !rawStat.includes('expir')
    );
  }

  if (metricType === 'yetToOffer') {
    const isYetToOfferFinal =
      finalStat === 'yet to offer' ||
      finalStat.includes('yet to offer') ||
      finalStat === 'pending for offer' ||
      finalStat === 'make offer';

    const isYetToOfferRaw =
      rawStat === 'yet to offer' ||
      rawStat.includes('yet to offer') ||
      rawStat === 'pending for offer' ||
      rawStat === 'make offer';

    const isYetToOfferPre =
      preStat === 'yet to offer' ||
      preStat.includes('yet to offer') ||
      preStat === 'pending for offer' ||
      preStat === 'make offer';

    if (finalStat) {
      return isYetToOfferFinal;
    }
    return isYetToOfferRaw || isYetToOfferPre;
  }

  return true;
}

/* ---------- Fluid & Cinematic Motion System (Zero-Reflow GPU Engine) ---------- */

function CountUpNum({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 700,
  formatInt = true,
  formatter = null,
}) {
  const spanRef = useRef(null);
  const prevRef = useRef(null);

  const formatNum = useCallback(
    (num) => {
      if (num === null || num === undefined || !Number.isFinite(Number(num))) return '—';
      const n = Number(num);
      if (typeof formatter === 'function') return `${prefix}${formatter(n)}${suffix}`;
      const formatted =
        decimals > 0
          ? n.toFixed(decimals)
          : formatInt
          ? fmt(Math.round(n))
          : String(Math.round(n));
      return `${prefix}${formatted}${suffix}`;
    },
    [decimals, prefix, suffix, formatInt, formatter]
  );

  // Initial static render (updates happen directly on the text node with 0 React re-renders)
  const initialText = useMemo(() => formatNum(value), []);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const writeText = (str) => {
      // Mutating nodeValue avoids childList MutationObserver triggers completely
      if (el.firstChild && el.firstChild.nodeType === 3) {
        el.firstChild.nodeValue = str;
      } else {
        el.textContent = str;
      }
    };

    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
      prevRef.current = null;
      writeText('—');
      return;
    }

    const target = Number(value);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || prevRef.current === target) {
      prevRef.current = target;
      writeText(formatNum(target));
      return;
    }

    const startVal =
      prevRef.current !== null && Number.isFinite(prevRef.current) ? prevRef.current : 0;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Expo ease-out for silky landing
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      writeText(formatNum(startVal + (target - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
        writeText(formatNum(target));
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration, formatNum]);

  return <span ref={spanRef}>{initialText}</span>;
}

function useFluidCinematicMotion(containerRef, deps = []) {
  useEffect(() => {
    const root = containerRef?.current;
    if (!root || typeof window === 'undefined') return;

    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    // 1. Card & Section Scroll Reveals
    const REVEAL_SELECTORS = [
      '.panel',
      '.opt6-kpi-grid > *',
      '.attr-kpi-grid-6 > *',
      '.attr-top-charts > *',
      '.attr-bottom-grid > *',
      '.funnel-visual-top > *',
      '.bifurcation-card-grid > *',
      '.channel-analysis-grid > *',
      '.cost-kpi-grid > *',
      '.daily-top-grid > *',
      '[data-motion="reveal"]',
    ].join(', ');

    const MULTI_CARD_CHILD =
      '.attr-kpi-grid-6, .funnel-visual-top, .channel-analysis-grid, .cost-kpi-grid, .daily-top-grid';

    const revealNode = (el) => {
      if (el.dataset.fcState === 'done') return;
      el.dataset.fcState = 'done';
      el.classList.remove('fc-pending');
      el.classList.add('fc-visible');

      const cleanup = () => {
        el.classList.add('fc-settled');
        el.style.removeProperty('--fc-delay');
      };
      el.addEventListener('transitionend', cleanup, { once: true });
      setTimeout(cleanup, 950);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const toReveal = [];
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            toReveal.push(entries[i].target);
            observer.unobserve(entries[i].target);
          }
        }
        if (toReveal.length) {
          requestAnimationFrame(() => {
            toReveal.forEach(revealNode);
          });
        }
      },
      {
        threshold: 0.01,
        rootMargin: '40px 0px 40px 0px',
      }
    );

    // 2. Line & Bar-Line Chart Motion Engine (Stroke Draw + Bar Cascade · Cinematic 1.65s · Replay on Every Scroll)
    const DUR_LINE = 1650;
    const DUR_BAR = 1050;
    const EASE_LINE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const EASE_BAR = 'cubic-bezier(0.16, 1, 0.3, 1)';
    const EASE_DOT = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    const trackedCharts = new Set();

    const isChartSvg = (svg) => {
      if (!svg || svg.closest('[data-screenshot-mode="true"]')) return false;
      const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      if (vb.length !== 4 || vb[2] < 360 || vb[3] < 180) return false;
      return Boolean(
        svg.querySelector('polyline, path[fill="none"], rect[rx="3"], rect[rx="5"]')
      );
    };

    const clearChartTimers = (svg) => {
      if (Array.isArray(svg._fcTimers)) {
        svg._fcTimers.forEach((id) => clearTimeout(id));
      }
      svg._fcTimers = [];
      if (svg._fcReplayTimer) {
        clearTimeout(svg._fcReplayTimer);
        svg._fcReplayTimer = 0;
      }
      if (svg._fcRaf1) cancelAnimationFrame(svg._fcRaf1);
      if (svg._fcRaf2) cancelAnimationFrame(svg._fcRaf2);
      svg._fcRaf1 = 0;
      svg._fcRaf2 = 0;
    };

    const getChartParts = (svg) => {
      const vb = (svg.getAttribute('viewBox') || '0 0 800 300')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      const vbW = vb[2] || 800;
      const vbH = vb[3] || 300;

      const bars = Array.from(svg.querySelectorAll('rect[rx="3"], rect[rx="5"]')).filter(
        (r) => (r.getAttribute('fill') || '').toLowerCase() !== 'transparent'
      );
      bars.sort(
        (a, b) => parseFloat(a.getAttribute('x') || '0') - parseFloat(b.getAttribute('x') || '0')
      );

      const solidLines = [];
      const dashedLines = [];
      Array.from(svg.querySelectorAll('polyline, path[fill="none"]')).forEach((el) => {
        if (el.getAttribute('stroke-dasharray')) dashedLines.push(el);
        else solidLines.push(el);
      });

      const areas = Array.from(svg.querySelectorAll('path')).filter((p) => {
        const f = (p.getAttribute('fill') || '').trim().toLowerCase();
        return f && f !== 'none' && f !== 'transparent';
      });

      const dots = Array.from(svg.querySelectorAll('circle'));
      const valueLabels = Array.from(svg.querySelectorAll('text')).filter((t) => {
        const anchor = (t.getAttribute('text-anchor') || '').toLowerCase();
        const y = parseFloat(t.getAttribute('y') || '0');
        return anchor === 'middle' && y > 0 && y < vbH - 22;
      });

      return { vbW, vbH, bars, solidLines, dashedLines, areas, dots, valueLabels };
    };

    const getChartDataSig = (svg) => {
      const { bars, solidLines, dashedLines, areas } = getChartParts(svg);
      const parts = [];
      solidLines.forEach((l) => parts.push(l.getAttribute('points') || l.getAttribute('d') || ''));
      dashedLines.forEach((l) => parts.push(l.getAttribute('d') || ''));
      areas.forEach((a) => parts.push(a.getAttribute('d') || ''));
      bars.forEach((b) => parts.push(`${b.getAttribute('x')}:${b.getAttribute('height')}`));
      return parts.join('|');
    };

    const resetChartSvg = (svg) => {
      clearChartTimers(svg);
      svg.dataset.fcChartState = 'ready';
      const { bars, solidLines, dashedLines, areas, dots, valueLabels } = getChartParts(svg);

      bars.forEach((bar) => {
        bar.style.transition = 'none';
        bar.style.transformBox = 'fill-box';
        bar.style.transformOrigin = 'center bottom';
        bar.style.transform = 'scaleY(0.01)';
        bar.style.opacity = '0';
      });

      solidLines.forEach((line) => {
        let len = 1200;
        try {
          len = Math.max(1, Math.ceil(line.getTotalLength()));
        } catch {}
        line.style.transition = 'none';
        line.style.strokeDasharray = `${len}px`;
        line.style.strokeDashoffset = `${len}px`;
        line.style.opacity = '0.92';
      });

      dashedLines.forEach((line) => {
        line.style.transition = 'none';
        line.style.clipPath = 'inset(-12px 100% -12px 0)';
        line.style.opacity = '0';
      });

      areas.forEach((area) => {
        area.style.transition = 'none';
        area.style.clipPath = 'inset(0 100% 0 0)';
        area.style.opacity = '0';
      });

      dots.forEach((dot) => {
        dot.style.transition = 'none';
        dot.style.transformBox = 'fill-box';
        dot.style.transformOrigin = 'center';
        dot.style.transform = 'scale(0.01)';
        dot.style.opacity = '0';
      });

      valueLabels.forEach((lbl) => {
        lbl.style.transition = 'none';
        lbl.style.opacity = '0';
      });
    };

    const playChartSvg = (svg) => {
      resetChartSvg(svg);
      svg.dataset.fcChartState = 'playing';
      svg.dataset.fcChartSig = getChartDataSig(svg);

      const { vbW, bars, solidLines, dashedLines, areas, dots, valueLabels } = getChartParts(svg);
      const hasBars = bars.length > 0;
      const lineBaseDelay = hasBars ? 260 : 80;

      svg._fcRaf1 = requestAnimationFrame(() => {
        svg._fcRaf2 = requestAnimationFrame(() => {
          bars.forEach((bar, i) => {
            const delay = Math.min(i, 28) * 38;
            bar.style.transition = `transform ${DUR_BAR}ms ${EASE_BAR} ${delay}ms, opacity 520ms ease-out ${delay}ms`;
            bar.style.transform = 'scaleY(1)';
            bar.style.opacity = '1';
          });

          areas.forEach((area, i) => {
            const delay = 140 + i * 180;
            area.style.transition = `clip-path ${DUR_LINE}ms ${EASE_LINE} ${delay}ms, opacity 850ms ease-out ${delay}ms`;
            area.style.clipPath = 'inset(0 0% 0 0)';
            area.style.opacity = '1';
          });

          solidLines.forEach((line, i) => {
            const delay = lineBaseDelay + i * 210;
            line.style.transition = `stroke-dashoffset ${DUR_LINE}ms ${EASE_LINE} ${delay}ms, opacity 420ms ease-out ${delay}ms`;
            line.style.strokeDashoffset = '0px';
            line.style.opacity = '1';

            const tid = setTimeout(() => {
              if (svg.dataset.fcChartState === 'playing') {
                line.style.transition = 'none';
                line.style.strokeDasharray = 'none';
              }
            }, delay + DUR_LINE + 80);
            svg._fcTimers.push(tid);
          });

          dashedLines.forEach((line, i) => {
            const delay = lineBaseDelay + (solidLines.length ? 180 : 60) + i * 160;
            line.style.transition = `clip-path ${DUR_LINE}ms ${EASE_LINE} ${delay}ms, opacity 520ms ease-out ${delay}ms`;
            line.style.clipPath = 'inset(-12px 0% -12px 0)';
            line.style.opacity = '1';
          });

          const xRatio = (xVal) => Math.max(0, Math.min(1, xVal / Math.max(1, vbW)));

          dots.forEach((dot) => {
            const cx = parseFloat(dot.getAttribute('cx') || '0');
            const delay = Math.round(lineBaseDelay + 140 + xRatio(cx) * (DUR_LINE * 0.72));
            dot.style.transition = `transform 460ms ${EASE_DOT} ${delay}ms, opacity 320ms ease-out ${delay}ms`;
            dot.style.transform = 'scale(1)';
            dot.style.opacity = '1';
          });

          valueLabels.forEach((lbl) => {
            const x = parseFloat(lbl.getAttribute('x') || '0');
            const delay = Math.round(
              (hasBars ? 240 : lineBaseDelay + 220) + xRatio(x) * (DUR_LINE * 0.68)
            );
            lbl.style.transition = `opacity 480ms ease-out ${delay}ms`;
            lbl.style.opacity = '1';
          });
        });
      });
    };

    const chartObserver = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const svg = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.12) {
            if (svg.dataset.fcChartState !== 'playing') {
              playChartSvg(svg);
            }
          } else if (!entry.isIntersecting) {
            // Reset only after completely leaving the viewport so scrolling back replays smoothly
            if (svg.dataset.fcChartState === 'playing') {
              resetChartSvg(svg);
            }
          }
        }
      },
      { threshold: [0, 0.12] }
    );

    const registerCharts = () => {
      const svgs = Array.from(root.querySelectorAll('svg'));
      for (let i = 0; i < svgs.length; i++) {
        const svg = svgs[i];
        if (!isChartSvg(svg)) continue;

        if (!trackedCharts.has(svg)) {
          trackedCharts.add(svg);
          svg.dataset.fcChartSig = getChartDataSig(svg);
          resetChartSvg(svg);
          chartObserver.observe(svg);

          // Replay cleanly if chart data changes via BU/Period/View-Mode filters (ignores hover state)
          const attrObs = new MutationObserver(() => {
            const nextSig = getChartDataSig(svg);
            if (!nextSig || nextSig === svg.dataset.fcChartSig) return;
            svg.dataset.fcChartSig = nextSig;
            if (svg.dataset.fcChartState !== 'playing') return;
            if (svg._fcReplayTimer) clearTimeout(svg._fcReplayTimer);
            svg._fcReplayTimer = setTimeout(() => {
              svg._fcReplayTimer = 0;
              if (svg.isConnected && svg.dataset.fcChartState === 'playing') {
                playChartSvg(svg);
              }
            }, 90);
          });
          attrObs.observe(svg, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['d', 'points', 'height'],
          });
          svg._fcAttrObs = attrObs;
        }
      }
    };

    const registerElements = () => {
      const nodes = Array.from(root.querySelectorAll(REVEAL_SELECTORS));
      const viewportLimit = window.innerHeight + 40;

      // Phase 1: Batch ALL DOM reads first
      const candidates = [];
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (el.dataset.fcState === 'done') continue;

        if (el.classList.contains('panel') && el.querySelector(MULTI_CARD_CHILD)) {
          el.dataset.fcState = 'done';
          continue;
        }

        const isScreenshot = Boolean(el.closest('[data-screenshot-mode="true"]'));
        const top = el.getBoundingClientRect().top;
        const parent = el.parentElement;
        const siblingIdx = parent ? Math.max(0, Array.prototype.indexOf.call(parent.children, el)) : 0;

        candidates.push({ el, isScreenshot, inView: top < viewportLimit, siblingIdx });
      }

      // Phase 2: Batch ALL DOM writes after reads finish
      const immediateReveal = [];
      for (let i = 0; i < candidates.length; i++) {
        const { el, isScreenshot, inView, siblingIdx } = candidates[i];
        if (isScreenshot) {
          el.dataset.fcState = 'done';
          continue;
        }

        if (el.dataset.fcState !== 'armed') {
          el.dataset.fcState = 'armed';
          const delayMs = Math.min(siblingIdx, 5) * 48;
          el.style.setProperty('--fc-delay', `${delayMs}ms`);
          el.classList.add('fc-block', 'fc-pending');
        }

        if (inView) {
          immediateReveal.push(el);
        } else {
          observer.observe(el);
        }
      }

      if (immediateReveal.length) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            immediateReveal.forEach(revealNode);
          });
        });
      }

      registerCharts();
    };

    registerElements();

    let mutRaf = 0;
    const mutObserver = new MutationObserver((mutations) => {
      let hasNewElements = false;
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1) {
            hasNewElements = true;
            break;
          }
        }
        if (hasNewElements) break;
      }
      if (!hasNewElements || mutRaf) return;
      mutRaf = requestAnimationFrame(() => {
        mutRaf = 0;
        registerElements();
      });
    });
    mutObserver.observe(root, { childList: true, subtree: true });

    return () => {
      if (mutRaf) cancelAnimationFrame(mutRaf);
      observer.disconnect();
      chartObserver.disconnect();
      mutObserver.disconnect();
      trackedCharts.forEach((svg) => {
        clearChartTimers(svg);
        if (svg._fcAttrObs) {
          svg._fcAttrObs.disconnect();
          svg._fcAttrObs = null;
        }
        delete svg.dataset.fcChartState;
        delete svg.dataset.fcChartSig;
      });
      trackedCharts.clear();
    };
  }, deps);
}

/* ---------- Access Gate ---------- */

function AccessGate({ children }) {
  const [allowedUsers, setAllowedUsers] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [emailInput, setEmailInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [loadingAccess, setLoadingAccess] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('ta_dashboard_user');
    if (saved) {
      try { setCurrentUser(JSON.parse(saved)); } catch {}
    }

    fetch(`/data/access.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((json) => {
        setAllowedUsers(Array.isArray(json.users) ? json.users : []);
        setLoadingAccess(false);
      })
      .catch(() => {
        setAllowedUsers([]);
        setLoadingAccess(false);
      });
  }, []);

  const verifyEmail = useCallback((email) => {
    const cleanEmail = norm(email);
    if (!allowedUsers) return;

    const match = allowedUsers.find((u) => norm(u.email) === cleanEmail);
    if (match) {
      const userObj = { email: cleanEmail, name: match.name || cleanEmail };
      setCurrentUser(userObj);
      localStorage.setItem('ta_dashboard_user', JSON.stringify(userObj));
      setAuthError('');
    } else {
      setCurrentUser(null);
      localStorage.removeItem('ta_dashboard_user');
      setAuthError(`Access denied for "${cleanEmail}". Ask the TA admin to add your email to the "Access" tab.`);
    }
  }, [allowedUsers]);

  const isAuthorized = useMemo(() => {
    if (!currentUser || !allowedUsers) return false;
    return allowedUsers.some((u) => norm(u.email) === norm(currentUser.email));
  }, [currentUser, allowedUsers]);

  if (loadingAccess) {
    return <div className="page"><main className="wrap"><p className="muted loading">Checking access permissions…</p></main></div>;
  }

  if (!isAuthorized) {
    return (
      <div className="page" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="fc-modal-panel" style={{ maxWidth: '430px', width: '100%', padding: '32px', borderRadius: '14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.14)', textAlign: 'center' }}>
          <p className="kicker" style={{ marginBottom: '6px' }}>Talent Acquisition</p>
          <h1 style={{ fontSize: '24px', marginBottom: '10px' }}>Authorized Access Only</h1>
          <p className="muted" style={{ fontSize: '14px', marginBottom: '24px' }}>Enter your approved email address to view the dashboard.</p>
          <form onSubmit={(e) => { e.preventDefault(); verifyEmail(emailInput); }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input type="email" required placeholder="Enter your work email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} style={{ padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(0,0,0,0.35)', color: '#fff', fontSize: '15px' }} />
            <button type="submit" style={{ padding: '12px 16px', borderRadius: '8px', border: '1px solid #eab308', background: '#059669', color: '#fff', fontWeight: 600, fontSize: '15px', cursor: 'pointer' }}>Verify Access</button>
          </form>
          {authError && <div style={{ marginTop: '16px', padding: '12px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', fontSize: '13px' }}>{authError}</div>}
        </div>
      </div>
    );
  }

  return children({ currentUser, onSignOut: () => { localStorage.removeItem('ta_dashboard_user'); setCurrentUser(null); } });
}

/* ---------- Total Positions Breakdown Modal (Overall / Replacement / New Roles + Clickable Pills -> Job List) ---------- */

function TotalPositionsModal({
  open,
  onClose,
  scopeBUs = [],
  allJobs = [],
  kpi = {},
  selectedBu,
  selectedHm = 'all',
  unitTitle,
}) {
  const [roleFilter, setRoleFilter] = useState('overall'); // 'overall' | 'replacement' | 'new'
  const [drillFilter, setDrillFilter] = useState(null); // { splitType: 'all'|'adHoc'|'monthlyApproved'|'lastMonthCf', buLabel: 'all'|string }

  useEffect(() => {
    if (!open) {
      setRoleFilter('overall');
      setDrillFilter(null);
    }
  }, [open]);

  const isReplacementJob = (j) =>
    Boolean(j.isReplacement) ||
    Number(j.replacement) > 0 ||
    norm(j.category).includes('replace');

  const scopedJobs = useMemo(() => {
    return (allJobs || []).filter((j) => {
      if (selectedBu !== 'all' && j.businessUnit !== selectedBu) return false;
      if (selectedHm !== 'all') {
        if (j.isManualForm) return false;
        if (norm(j.hiringManager) !== norm(selectedHm)) return false;
      }
      return true;
    });
  }, [allJobs, selectedBu, selectedHm]);

  const roleCounts = useMemo(() => {
    let replacement = 0;
    let newRoles = 0;
    scopedJobs.forEach((j) => {
      const t = Number(j.total) || 0;
      if (isReplacementJob(j)) replacement += t;
      else newRoles += t;
    });
    return {
      overall: kpi.total || replacement + newRoles,
      replacement,
      newRoles,
    };
  }, [scopedJobs, kpi.total]);

  const { rows, totals } = useMemo(() => {
    if (roleFilter === 'overall') {
      const mapped = scopeBUs.map((b) => ({
        key: `${b.unitKey || 'u'}-${b.label}`,
        label: b.label,
        total: b.manpower?.total || 0,
        adHoc: b.manpower?.adHoc || 0,
        monthlyApproved: b.manpower?.monthlyApproved || 0,
        lastMonthCf: b.manpower?.lastMonthCf || 0,
      }));
      return {
        rows: mapped,
        totals: {
          total: kpi.total || 0,
          adHoc: kpi.adHoc || 0,
          monthlyApproved: kpi.monthlyApproved || 0,
          lastMonthCf: kpi.lastMonthCf || 0,
        },
      };
    }

    const byBu = {};
    scopedJobs.forEach((j) => {
      const isRep = isReplacementJob(j);
      if (roleFilter === 'replacement' && !isRep) return;
      if (roleFilter === 'new' && isRep) return;

      const label = j.businessUnit;
      if (!byBu[label]) {
        byBu[label] = { total: 0, adHoc: 0, monthlyApproved: 0, lastMonthCf: 0 };
      }
      byBu[label].total += Number(j.total) || 0;
      byBu[label].adHoc += Number(j.adHoc) || 0;
      byBu[label].monthlyApproved += Number(j.monthlyApproved) || 0;
      byBu[label].lastMonthCf += Number(j.lastMonthCf) || 0;
    });

    const mapped = scopeBUs.map((b) => {
      const hit = byBu[b.label] || { total: 0, adHoc: 0, monthlyApproved: 0, lastMonthCf: 0 };
      return {
        key: `${b.unitKey || 'u'}-${b.label}`,
        label: b.label,
        ...hit,
      };
    });

    const sum = mapped.reduce(
      (acc, r) => ({
        total: acc.total + r.total,
        adHoc: acc.adHoc + r.adHoc,
        monthlyApproved: acc.monthlyApproved + r.monthlyApproved,
        lastMonthCf: acc.lastMonthCf + r.lastMonthCf,
      }),
      { total: 0, adHoc: 0, monthlyApproved: 0, lastMonthCf: 0 }
    );

    return { rows: mapped, totals: sum };
  }, [roleFilter, scopeBUs, scopedJobs, kpi]);

  const drilledJobs = useMemo(() => {
    if (!drillFilter) return [];
    const targetBu = drillFilter.buLabel && drillFilter.buLabel !== 'all' ? drillFilter.buLabel : selectedBu;

    return scopedJobs.filter((j) => {
      const isRep = isReplacementJob(j);
      if (roleFilter === 'replacement' && !isRep) return false;
      if (roleFilter === 'new' && isRep) return false;
      if (targetBu !== 'all' && j.businessUnit !== targetBu) return false;

      if (drillFilter.splitType === 'adHoc') return (Number(j.adHoc) || 0) > 0;
      if (drillFilter.splitType === 'monthlyApproved') return (Number(j.monthlyApproved) || 0) > 0;
      if (drillFilter.splitType === 'lastMonthCf') return (Number(j.lastMonthCf) || 0) > 0;
      return (Number(j.total) || 0) > 0;
    });
  }, [drillFilter, scopedJobs, roleFilter, selectedBu]);

  const drilledPosSum = useMemo(() => {
    if (!drillFilter) return 0;
    const field = drillFilter.splitType === 'all' ? 'total' : drillFilter.splitType;
    return drilledJobs.reduce((acc, j) => acc + (Number(j[field]) || 0), 0);
  }, [drillFilter, drilledJobs]);

  if (!open) return null;

  const totalPos = totals.total || 0;
  const adHoc = totals.adHoc || 0;
  const monthlyApproved = totals.monthlyApproved || 0;
  const lastMonthCf = totals.lastMonthCf || 0;

  const pct = (val) => (totalPos > 0 ? Math.round((val / totalPos) * 1000) / 10 : 0);

  const roleFilterOptions = [
    { key: 'overall', label: 'Overall', count: roleCounts.overall, activeBg: '#0284c7', activeBorder: '#38bdf8' },
    { key: 'replacement', label: 'Replacement', count: roleCounts.replacement, activeBg: '#b45309', activeBorder: '#f59e0b' },
    { key: 'new', label: 'New Roles', count: roleCounts.newRoles, activeBg: '#059669', activeBorder: '#10b981' },
  ];

  const activeFilterLabel =
    roleFilter === 'replacement'
      ? 'Replacement Roles'
      : roleFilter === 'new'
      ? 'New Roles'
      : 'Total Positions';

  const splitTypeLabels = {
    all: activeFilterLabel,
    adHoc: 'Ad-Hoc',
    monthlyApproved: 'Monthly Approved',
    lastMonthCf: 'Last Month C/F',
  };

  const splitCards = [
    {
      key: 'adHoc',
      label: 'Ad-Hoc',
      value: adHoc,
      share: pct(adHoc),
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.12)',
      border: 'rgba(56, 189, 248, 0.4)',
    },
    {
      key: 'monthlyApproved',
      label: 'Monthly Approved',
      value: monthlyApproved,
      share: pct(monthlyApproved),
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.4)',
    },
    {
      key: 'lastMonthCf',
      label: 'Last Month C/F',
      value: lastMonthCf,
      share: pct(lastMonthCf),
      color: '#eab308',
      bg: 'rgba(234, 179, 8, 0.12)',
      border: 'rgba(234, 179, 8, 0.4)',
    },
  ];

  const renderClickNum = (val, color, onClick, labelHint) => {
    const n = Number(val) || 0;
    if (n <= 0) return <span style={{ color, opacity: 0.45 }}>0</span>;
    return (
      <button
        type="button"
        onClick={onClick}
        title={labelHint || 'Click to view jobs'}
        style={{
          background:
            color === '#10b981'
              ? 'rgba(16, 185, 129, 0.15)'
              : color === '#eab308'
              ? 'rgba(234, 179, 8, 0.15)'
              : color === '#38bdf8'
              ? 'rgba(56, 189, 248, 0.15)'
              : 'rgba(248, 250, 252, 0.12)',
          border: `1px solid ${color}`,
          borderRadius: '6px',
          padding: '2px 9px',
          color,
          fontWeight: 700,
          fontSize: '12.5px',
          cursor: 'pointer',
        }}
      >
        {fmt(n)}
      </button>
    );
  };

  return (
    <div
      className="fc-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="fc-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0f172a',
          color: '#f8fafc',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: drillFilter ? '1220px' : '880px',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.65)',
          transition: 'max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#eab308', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Total Positions Split ·{' '}
              {drillFilter?.buLabel && drillFilter.buLabel !== 'all'
                ? drillFilter.buLabel
                : selectedBu === 'all'
                ? 'All Business Units'
                : selectedBu}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: '20px' }}>
              {drillFilter
                ? `${splitTypeLabels[drillFilter.splitType] || 'Positions'} (${roleFilter === 'overall' ? 'Overall' : activeFilterLabel}) — ${fmt(drilledJobs.length)} Jobs (${fmt(drilledPosSum)} Positions)`
                : `${unitTitle} — ${fmt(totalPos)} ${activeFilterLabel}`}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {drillFilter && (
              <button
                type="button"
                onClick={() => setDrillFilter(null)}
                style={{
                  padding: '7px 13px',
                  borderRadius: '8px',
                  border: '1px solid rgba(56, 189, 248, 0.5)',
                  background: 'rgba(56, 189, 248, 0.14)',
                  color: '#38bdf8',
                  fontWeight: 700,
                  fontSize: '12.5px',
                  cursor: 'pointer',
                }}
              >
                ← Back to BU Summary
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              style={{
                background: 'rgba(148, 163, 184, 0.15)',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                borderRadius: '8px',
                color: 'inherit',
                width: '34px',
                height: '34px',
                fontSize: '18px',
                cursor: 'pointer',
              }}
            >
              &times;
            </button>
          </div>
        </div>

        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
          {/* Overall / Replacement / New Roles Filter Buttons */}
          <div
            role="tablist"
            aria-label="Filter positions by role type"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '18px',
            }}
          >
            {roleFilterOptions.map((opt) => {
              const isActive = roleFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setRoleFilter(opt.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderRadius: '9px',
                    border: isActive
                      ? `1.5px solid ${opt.activeBorder}`
                      : '1px solid rgba(148, 163, 184, 0.28)',
                    background: isActive ? opt.activeBg : 'rgba(255, 255, 255, 0.04)',
                    color: isActive ? '#ffffff' : '#cbd5e1',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>{opt.label}</span>
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 800,
                      padding: '1px 8px',
                      borderRadius: '999px',
                      background: isActive ? 'rgba(0, 0, 0, 0.28)' : 'rgba(255, 255, 255, 0.09)',
                      color: '#ffffff',
                    }}
                  >
                    {fmt(opt.count)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clickable Split Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '14px',
              marginBottom: '18px',
            }}
          >
            {splitCards.map((c) => {
              const isSelectedCard =
                drillFilter &&
                drillFilter.splitType === c.key &&
                (drillFilter.buLabel === 'all' || !drillFilter.buLabel);
              return (
                <div
                  key={c.key}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setDrillFilter(
                      isSelectedCard ? null : { splitType: c.key, buLabel: 'all' }
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDrillFilter(
                        isSelectedCard ? null : { splitType: c.key, buLabel: 'all' }
                      );
                    }
                  }}
                  title={`Click to view ${c.label} jobs`}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '10px',
                    background: c.bg,
                    border: isSelectedCard ? `2px solid ${c.color}` : `1px solid ${c.border}`,
                    boxShadow: isSelectedCard ? `0 0 0 3px ${c.bg}` : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: c.color, letterSpacing: '0.03em' }}>
                      {c.label}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: 'rgba(0,0,0,0.25)',
                        color: c.color,
                      }}
                    >
                      {isSelectedCard ? 'Showing Jobs' : 'View Jobs →'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ fontSize: '26px', color: c.color, lineHeight: 1.1 }}>{fmt(c.value)}</strong>
                    <span style={{ fontSize: '12px', fontWeight: 600, opacity: 0.85 }}>{c.share}% of total</span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '3px', overflow: 'hidden', marginTop: '4px' }}>
                    <div style={{ width: `${Math.min(100, c.share)}%`, height: '100%', background: c.color, borderRadius: '3px', transition: 'width 680ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                  </div>
                </div>
              );
            })}
          </div>

          {!drillFilter ? (
            <>
              <p className="muted" style={{ margin: '0 0 10px', fontSize: '12.5px' }}>
                Click any card above or any number pill below to view the matching jobs directly:
              </p>
              <div className="table-scroll">
                <table className="bu-table" style={{ margin: 0, width: '100%', tableLayout: 'fixed', minWidth: '540px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '36%' }}>Business Unit</th>
                      <th className="n" style={{ width: '16%' }}>Total Positions</th>
                      <th className="n" style={{ width: '16%', color: '#38bdf8' }}>Ad-Hoc</th>
                      <th className="n" style={{ width: '16%', color: '#10b981' }}>Monthly Approved</th>
                      <th className="n" style={{ width: '16%', color: '#eab308' }}>Last Month C/F</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</td>
                        <td className="n" style={{ fontWeight: 700 }}>
                          {renderClickNum(
                            r.total,
                            '#e2e8f0',
                            () => setDrillFilter({ splitType: 'all', buLabel: r.label }),
                            `View all ${activeFilterLabel.toLowerCase()} in ${r.label}`
                          )}
                        </td>
                        <td className="n">
                          {renderClickNum(
                            r.adHoc,
                            '#38bdf8',
                            () => setDrillFilter({ splitType: 'adHoc', buLabel: r.label }),
                            `View Ad-Hoc jobs in ${r.label}`
                          )}
                        </td>
                        <td className="n">
                          {renderClickNum(
                            r.monthlyApproved,
                            '#10b981',
                            () => setDrillFilter({ splitType: 'monthlyApproved', buLabel: r.label }),
                            `View Monthly Approved jobs in ${r.label}`
                          )}
                        </td>
                        <td className="n">
                          {renderClickNum(
                            r.lastMonthCf,
                            '#eab308',
                            () => setDrillFilter({ splitType: 'lastMonthCf', buLabel: r.label }),
                            `View Last Month C/F jobs in ${r.label}`
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr
                      style={{
                        fontWeight: 800,
                        background: '#1e293b',
                        color: '#f8fafc',
                        borderTop: '2px solid rgba(56, 189, 248, 0.45)',
                      }}
                    >
                      <td style={{ background: 'transparent', color: 'inherit' }}>Total</td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          totalPos,
                          '#e2e8f0',
                          () => setDrillFilter({ splitType: 'all', buLabel: 'all' }),
                          `View all ${activeFilterLabel.toLowerCase()}`
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          adHoc,
                          '#38bdf8',
                          () => setDrillFilter({ splitType: 'adHoc', buLabel: 'all' }),
                          'View all Ad-Hoc jobs'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          monthlyApproved,
                          '#10b981',
                          () => setDrillFilter({ splitType: 'monthlyApproved', buLabel: 'all' }),
                          'View all Monthly Approved jobs'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          lastMonthCf,
                          '#eab308',
                          () => setDrillFilter({ splitType: 'lastMonthCf', buLabel: 'all' }),
                          'View all Last Month C/F jobs'
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : (
            <div className="table-scroll">
              {drilledJobs.length === 0 ? (
                <p className="muted" style={{ textAlign: 'center', padding: '28px 0' }}>
                  No matching jobs found for this selection.
                </p>
              ) : (
                <table className="jobs" style={{ margin: 0, width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Job ID</th>
                      <th>Role</th>
                      <th>Business Unit</th>
                      <th>Department</th>
                      <th>Cat.</th>
                      <th>Status</th>
                      <th>Job Health</th>
                      <th className="n">Total</th>
                      <th className="n" style={{ color: '#38bdf8' }}>Ad-Hoc</th>
                      <th className="n" style={{ color: '#10b981' }}>Approved</th>
                      <th className="n" style={{ color: '#eab308' }}>C/F</th>
                      <th className="n">Yet to Offer</th>
                      <th className="n">Offered</th>
                      <th className="n">Joined</th>
                      <th className="n">Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drilledJobs.map((j, idx) => {
                      const isRep = isReplacementJob(j);
                      return (
                        <tr
                          key={`${j.unitKey || 'u'}-${j.jobId}-${idx}`}
                          style={
                            isRep
                              ? {
                                  background: 'rgba(245, 158, 11, 0.12)',
                                  boxShadow: 'inset 3px 0 0 #f59e0b',
                                }
                              : undefined
                          }
                        >
                          <td className="mono" style={{ fontWeight: 700, color: '#38bdf8', whiteSpace: 'nowrap' }}>
                            {j.jobId || '—'}
                            {isRep && (
                              <span
                                style={{
                                  marginLeft: '6px',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  fontSize: '9.5px',
                                  fontWeight: 700,
                                  background: 'rgba(245, 158, 11, 0.25)',
                                  border: '1px solid rgba(245, 158, 11, 0.6)',
                                  color: '#fde68a',
                                }}
                              >
                                REP
                              </span>
                            )}
                          </td>
                          <td style={{ fontWeight: 600 }}>{j.role || '—'}</td>
                          <td>{j.businessUnit || '—'}</td>
                          <td>{j.department || '—'}</td>
                          <td>{j.category || '—'}</td>
                          <td>{j.status && j.status !== '—' ? <StatusBadge status={j.status} /> : '—'}</td>
                          <td><JobHealthBadge health={j.jobHealth} /></td>
                          <td className="n" style={{ fontWeight: 700 }}>{fmt(j.total)}</td>
                          <td className="n" style={{ color: '#38bdf8', fontWeight: 600 }}>{fmt(j.adHoc)}</td>
                          <td className="n" style={{ color: '#10b981', fontWeight: 600 }}>{fmt(j.monthlyApproved)}</td>
                          <td className="n" style={{ color: '#eab308', fontWeight: 600 }}>{fmt(j.lastMonthCf)}</td>
                          <td className="n">{fmt(j.yetToOffer)}</td>
                          <td className="n">{fmt(j.offered)}</td>
                          <td className="n">{fmt(j.joined)}</td>
                          <td className="n strong" style={{ color: '#fde047', fontWeight: 800 }}>{fmt(j.pending)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
/* ---------- Pending Positions Breakdown Modal (Clickable Cards & Table Cells -> Job List & Full Details) ---------- */

function PendingPositionsModal({ open, onClose, scopeBUs = [], allJobs = [], kpi = {}, selectedBu, unitTitle }) {
  const [drillFilter, setDrillFilter] = useState(null);

  useEffect(() => {
    if (!open) setDrillFilter(null);
  }, [open]);

  const onTrack = kpi.pendingOnTrack || 0;
  const delayed = kpi.pendingDelayed || 0;
  const critical = kpi.pendingCritical || 0;
  const totalHealthPending = onTrack + delayed + critical;
  const denom = totalHealthPending > 0 ? totalHealthPending : (kpi.pending || 1);

  const pct = (val) => (denom > 0 ? Math.round((val / denom) * 1000) / 10 : 0);

  const healthCards = [
    {
      key: 'On Track',
      label: 'On Track',
      value: onTrack,
      share: pct(onTrack),
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.45)',
    },
    {
      key: 'Delayed',
      label: 'Delayed',
      value: delayed,
      share: pct(delayed),
      color: '#eab308',
      bg: 'rgba(234, 179, 8, 0.12)',
      border: 'rgba(234, 179, 8, 0.45)',
    },
    {
      key: 'Critical',
      label: 'Critical',
      value: critical,
      share: pct(critical),
      color: '#f87171',
      bg: 'rgba(239, 68, 68, 0.12)',
      border: 'rgba(239, 68, 68, 0.45)',
    },
  ];

  const drilledJobs = useMemo(() => {
    if (!drillFilter) return [];
    const targetBu = drillFilter.buLabel && drillFilter.buLabel !== 'all' ? drillFilter.buLabel : selectedBu;

    return (allJobs || []).filter((j) => {
      if (j.isManualForm) return false;
      const st = norm(j.status);
      const jh = norm(j.jobHealth);
      if (st === 'closed' || jh.includes('close')) return false;
      if ((Number(j.pending) || 0) <= 0) return false;

      if (targetBu !== 'all' && j.businessUnit !== targetBu) return false;

      if (drillFilter.health === 'On Track') return jh.includes('track');
      if (drillFilter.health === 'Delayed') return jh.includes('delay');
      if (drillFilter.health === 'Critical') return jh.includes('crit');
      return jh.includes('track') || jh.includes('delay') || jh.includes('crit');
    });
  }, [drillFilter, allJobs, selectedBu]);

  const drilledPendingSum = useMemo(() => {
    return drilledJobs.reduce((acc, j) => acc + (Number(j.pending) || 0), 0);
  }, [drilledJobs]);

  if (!open) return null;

  const renderClickNum = (val, color, onClick, labelHint) => {
    const n = Number(val) || 0;
    if (n <= 0) return <span style={{ color, opacity: 0.45 }}>0</span>;
    return (
      <button
        type="button"
        onClick={onClick}
        title={labelHint || 'Click to view jobs'}
        style={{
          background:
            color === '#10b981'
              ? 'rgba(16, 185, 129, 0.15)'
              : color === '#eab308'
              ? 'rgba(234, 179, 8, 0.15)'
              : color === '#f87171'
              ? 'rgba(239, 68, 68, 0.15)'
              : 'rgba(56, 189, 248, 0.15)',
          border: `1px solid ${color}`,
          borderRadius: '6px',
          padding: '2px 9px',
          color,
          fontWeight: 700,
          fontSize: '12.5px',
          cursor: 'pointer',
        }}
      >
        {fmt(n)}
      </button>
    );
  };

  return (
    <div
      className="fc-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="fc-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0f172a',
          color: '#f8fafc',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: drillFilter ? '1180px' : '880px',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.65)',
          transition: 'max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#eab308', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Pending Positions by Job Health (Excluding Closed) ·{' '}
              {drillFilter?.buLabel && drillFilter.buLabel !== 'all'
                ? drillFilter.buLabel
                : selectedBu === 'all'
                ? 'All Business Units'
                : selectedBu}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: '20px' }}>
              {drillFilter
                ? `${drillFilter.health === 'all' ? 'All Active Health Categories' : drillFilter.health} — ${fmt(drilledJobs.length)} Jobs (${fmt(drilledPendingSum)} Pending Positions)`
                : `${unitTitle} — ${fmt(totalHealthPending || kpi.pending)} Pending Positions`}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {drillFilter && (
              <button
                type="button"
                onClick={() => setDrillFilter(null)}
                style={{
                  padding: '7px 13px',
                  borderRadius: '8px',
                  border: '1px solid rgba(56, 189, 248, 0.5)',
                  background: 'rgba(56, 189, 248, 0.14)',
                  color: '#38bdf8',
                  fontWeight: 700,
                  fontSize: '12.5px',
                  cursor: 'pointer',
                }}
              >
                ← Back to BU Summary
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              style={{
                background: 'rgba(148, 163, 184, 0.15)',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                borderRadius: '8px',
                color: 'inherit',
                width: '34px',
                height: '34px',
                fontSize: '18px',
                cursor: 'pointer',
              }}
            >
              &times;
            </button>
          </div>
        </div>

        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '14px',
              marginBottom: '18px',
            }}
          >
            {healthCards.map((c) => {
              const isSelectedCard = drillFilter && drillFilter.health === c.key && (drillFilter.buLabel === 'all' || !drillFilter.buLabel);
              return (
                <div
                  key={c.key}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setDrillFilter(
                      isSelectedCard ? null : { health: c.key, buLabel: 'all' }
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDrillFilter(isSelectedCard ? null : { health: c.key, buLabel: 'all' });
                    }
                  }}
                  title={`Click to view ${c.label} jobs`}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '10px',
                    background: c.bg,
                    border: isSelectedCard ? `2px solid ${c.color}` : `1px solid ${c.border}`,
                    boxShadow: isSelectedCard ? `0 0 0 3px ${c.bg}` : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: c.color, letterSpacing: '0.03em' }}>
                      {c.label}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: 'rgba(0,0,0,0.25)',
                        color: c.color,
                      }}
                    >
                      {isSelectedCard ? 'Showing Jobs' : 'View Jobs →'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ fontSize: '26px', color: c.color, lineHeight: 1.1 }}>{fmt(c.value)}</strong>
                    <span style={{ fontSize: '12px', fontWeight: 600, opacity: 0.85 }}>{c.share}% of pending</span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '3px', overflow: 'hidden', marginTop: '4px' }}>
                    <div style={{ width: `${Math.min(100, c.share)}%`, height: '100%', background: c.color, borderRadius: '3px', transition: 'width 680ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                  </div>
                </div>
              );
            })}
          </div>

          {!drillFilter ? (
            <>
              <p className="muted" style={{ margin: '0 0 10px', fontSize: '12.5px' }}>
                Click any card above or any number in the table below to see the full list of jobs and details:
              </p>
              <div className="table-scroll">
                <table className="bu-table" style={{ margin: 0, width: '100%', tableLayout: 'fixed', minWidth: '540px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '36%' }}>Business Unit</th>
                      <th className="n" style={{ width: '16%' }}>Pending Positions</th>
                      <th className="n" style={{ width: '16%', color: '#10b981' }}>On Track</th>
                      <th className="n" style={{ width: '16%', color: '#eab308' }}>Delayed</th>
                      <th className="n" style={{ width: '16%', color: '#f87171' }}>Critical</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scopeBUs.map((b) => {
                      const buOnTrack = b.manpower?.pendingOnTrack || 0;
                      const buDelayed = b.manpower?.pendingDelayed || 0;
                      const buCritical = b.manpower?.pendingCritical || 0;
                      const buHealthSum = buOnTrack + buDelayed + buCritical;
                      return (
                        <tr key={`${b.unitKey || 'u'}-${b.label}`}>
                          <td style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.label}</td>
                          <td className="n" style={{ fontWeight: 700 }}>
                            {renderClickNum(
                              buHealthSum || b.manpower?.pending,
                              '#38bdf8',
                              () => setDrillFilter({ health: 'all', buLabel: b.label }),
                              `View all pending jobs in ${b.label}`
                            )}
                          </td>
                          <td className="n">
                            {renderClickNum(
                              buOnTrack,
                              '#10b981',
                              () => setDrillFilter({ health: 'On Track', buLabel: b.label }),
                              `View On Track pending jobs in ${b.label}`
                            )}
                          </td>
                          <td className="n">
                            {renderClickNum(
                              buDelayed,
                              '#eab308',
                              () => setDrillFilter({ health: 'Delayed', buLabel: b.label }),
                              `View Delayed pending jobs in ${b.label}`
                            )}
                          </td>
                          <td className="n">
                            {renderClickNum(
                              buCritical,
                              '#f87171',
                              () => setDrillFilter({ health: 'Critical', buLabel: b.label }),
                              `View Critical pending jobs in ${b.label}`
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr
                      style={{
                        fontWeight: 800,
                        background: '#1e293b',
                        color: '#f8fafc',
                        borderTop: '2px solid rgba(234, 179, 8, 0.45)',
                      }}
                    >
                      <td style={{ background: 'transparent', color: 'inherit' }}>Total</td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          totalHealthPending || kpi.pending,
                          '#38bdf8',
                          () => setDrillFilter({ health: 'all', buLabel: 'all' }),
                          'View all pending jobs'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          onTrack,
                          '#10b981',
                          () => setDrillFilter({ health: 'On Track', buLabel: 'all' }),
                          'View all On Track pending jobs'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          delayed,
                          '#eab308',
                          () => setDrillFilter({ health: 'Delayed', buLabel: 'all' }),
                          'View all Delayed pending jobs'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          critical,
                          '#f87171',
                          () => setDrillFilter({ health: 'Critical', buLabel: 'all' }),
                          'View all Critical pending jobs'
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : (
            <div className="table-scroll">
              {drilledJobs.length === 0 ? (
                <p className="muted" style={{ textAlign: 'center', padding: '28px 0' }}>
                  No pending jobs found for this filter.
                </p>
              ) : (
                <table className="jobs" style={{ margin: 0, width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Job ID</th>
                      <th>Role</th>
                      <th>Business Unit</th>
                      <th>Department</th>
                      <th>Cat.</th>
                      <th>Status</th>
                      <th>Job Health</th>
                      <th className="n">Req Act. Date</th>
                      <th className="n">Target Date</th>
                      <th className="n">Days to Target</th>
                      <th className="n">Total</th>
                      <th className="n">TOF</th>
                      <th className="n">Yet to Offer</th>
                      <th className="n">Offered</th>
                      <th className="n">Joined</th>
                      <th className="n">Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drilledJobs.map((j, idx) => (
                      <tr key={`${j.unitKey || 'u'}-${j.jobId}-${idx}`}>
                        <td className="mono" style={{ fontWeight: 700, color: '#38bdf8', whiteSpace: 'nowrap' }}>{j.jobId || '—'}</td>
                        <td style={{ fontWeight: 600 }}>{j.role || '—'}</td>
                        <td>{j.businessUnit || '—'}</td>
                        <td>{j.department || '—'}</td>
                        <td>{j.category || '—'}</td>
                        <td><StatusBadge status={j.status} /></td>
                        <td><JobHealthBadge health={j.jobHealth} /></td>
                        <td className="n" style={{ whiteSpace: 'nowrap' }}>{j.reqActivationDate || '—'}</td>
                        <td className="n" style={{ whiteSpace: 'nowrap' }}>{j.targetDate || '—'}</td>
                        <td className="n">{j.daysToTarget || '—'}</td>
                        <td className="n">{fmt(j.total)}</td>
                        <td className="n">{fmt(j.topOfFunnel)}</td>
                        <td className="n">{fmt(j.yetToOffer)}</td>
                        <td className="n">{fmt(j.offered)}</td>
                        <td className="n">{fmt(j.joined)}</td>
                        <td className="n strong" style={{ color: '#fde047', fontWeight: 800 }}>{fmt(j.pending)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Jobs With < 5 CVs Modal ---------- */

function CvLess5Modal({ open, onClose, jobs = [], selectedBu, unitTitle }) {
  if (!open) return null;

  return (
    <div
      className="fc-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="fc-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0f172a',
          color: '#f8fafc',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '960px',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.65)',
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#f87171', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Low Top-of-Funnel Alert (CV &lt; 5) · {selectedBu === 'all' ? 'All Business Units' : selectedBu}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: '20px' }}>
              {unitTitle} — {fmt(jobs.length)} {jobs.length === 1 ? 'Job Has' : 'Jobs Have'} Less Than 5 CVs
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: 'rgba(148, 163, 184, 0.15)',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              borderRadius: '8px',
              color: 'inherit',
              width: '34px',
              height: '34px',
              fontSize: '18px',
              cursor: 'pointer',
            }}
          >
            &times;
          </button>
        </div>

        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1 }}>
          {jobs.length === 0 ? (
            <p className="muted" style={{ textAlign: 'center', padding: '28px 0' }}>
              No jobs currently flagged with less than 5 CVs for this selection.
            </p>
          ) : (
            <div className="table-scroll">
              <table className="jobs" style={{ margin: 0, width: '100%' }}>
                <thead>
                  <tr>
                    <th>Job ID</th>
                    <th>Role</th>
                    <th>Business Unit</th>
                    <th>Department</th>
                    <th>Category</th>
                    <th className="n">Req Act. Date</th>
                    <th className="n">TOF (Top of Funnel)</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((j, idx) => (
                    <tr key={`${j.unitKey || 'u'}-${j.jobId}-${idx}`}>
                      <td className="mono" style={{ fontWeight: 700, color: '#38bdf8' }}>{j.jobId || '—'}</td>
                      <td style={{ fontWeight: 600 }}>{j.role || '—'}</td>
                      <td>{j.businessUnit || '—'}</td>
                      <td>{j.department || '—'}</td>
                      <td>{j.category || '—'}</td>
                      <td className="n" style={{ whiteSpace: 'nowrap' }}>{j.reqActivationDate || '—'}</td>
                      <td className="n" style={{ fontWeight: 800, color: '#f87171' }}>{fmt(j.topOfFunnel)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
/* ---------- Current Month Attrition Modal (BU Summary -> Clickable Pills -> Exited Employee List) ---------- */

function CurrentMonthAttritionModal({
  open,
  onClose,
  attritionSummary,
  selectedBu,
  unitTitle,
}) {
  const [drillFilter, setDrillFilter] = useState(null); // { buLabel: 'all'|string, type: 'all'|'voluntary'|'involuntary'|'infant' }
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) {
      setDrillFilter(null);
      setSearch('');
    }
  }, [open]);

  const rows = attritionSummary?.buRows || [];
  const totals = attritionSummary?.totals || {
    openingHc: 0,
    joiners: 0,
    exits: 0,
    voluntary: 0,
    involuntary: 0,
    infant: 0,
    closingHc: 0,
    avgHc: 0,
    attritionPct: 0,
  };
  const allExits = attritionSummary?.exitRecords || [];
  const monthLabel = attritionSummary?.monthLabel || formatYearMonth(todayIST().slice(0, 7));

  const drilledEmployees = useMemo(() => {
    if (!drillFilter) return [];
    const q = search.trim().toLowerCase();

    return allExits.filter((r) => {
      if (drillFilter.buLabel && drillFilter.buLabel !== 'all' && r.businessUnit !== drillFilter.buLabel) {
        return false;
      }
      if (drillFilter.type === 'voluntary' && r.exitType === 'Involuntary') return false;
      if (drillFilter.type === 'involuntary' && r.exitType !== 'Involuntary') return false;
      if (drillFilter.type === 'infant' && !(r.tenureDays !== null && r.tenureDays !== undefined && r.tenureDays <= 90)) {
        return false;
      }
      if (!q) return true;
      return [
        r.empId,
        r.fullName,
        r.businessUnit,
        r.department,
        r.designation,
        r.directManager,
        r.managerBand,
        r.salaryBracket,
        r.exitType,
        r.deactivationReason,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [drillFilter, allExits, search]);

  if (!open) return null;

  const typeLabels = {
    all: 'All Exits',
    voluntary: 'Voluntary Exits',
    involuntary: 'Involuntary Exits',
    infant: 'Early Exits (≤90 Days)',
  };

  const pctOfExits = (val) => (totals.exits > 0 ? Math.round((val / totals.exits) * 1000) / 10 : 0);

  const summaryCards = [
    {
      key: 'all',
      label: `Total Exits (${monthLabel})`,
      value: totals.exits,
      sub: `${totals.attritionPct.toFixed(1)}% Attrition Rate`,
      share: Math.min(100, totals.attritionPct * 2),
      color: '#f87171',
      bg: 'rgba(248, 113, 113, 0.12)',
      border: 'rgba(248, 113, 113, 0.45)',
    },
    {
      key: 'voluntary',
      label: 'Voluntary',
      value: totals.voluntary,
      sub: `${pctOfExits(totals.voluntary)}% of exits`,
      share: pctOfExits(totals.voluntary),
      color: '#fbbf24',
      bg: 'rgba(234, 179, 8, 0.12)',
      border: 'rgba(234, 179, 8, 0.42)',
    },
    {
      key: 'involuntary',
      label: 'Involuntary',
      value: totals.involuntary,
      sub: `${pctOfExits(totals.involuntary)}% of exits`,
      share: pctOfExits(totals.involuntary),
      color: '#fb923c',
      bg: 'rgba(249, 115, 22, 0.12)',
      border: 'rgba(249, 115, 22, 0.42)',
    },
    {
      key: 'infant',
      label: '≤90 Days Exits',
      value: totals.infant,
      sub: `${pctOfExits(totals.infant)}% early attrition`,
      share: pctOfExits(totals.infant),
      color: '#c084fc',
      bg: 'rgba(167, 139, 250, 0.12)',
      border: 'rgba(167, 139, 250, 0.42)',
    },
  ];

  const renderClickNum = (val, color, onClick, labelHint) => {
    const n = Number(val) || 0;
    if (n <= 0) return <span style={{ color, opacity: 0.4 }}>0</span>;
    return (
      <button
        type="button"
        onClick={onClick}
        title={labelHint || 'Click to view exited employees'}
        style={{
          background:
            color === '#f87171'
              ? 'rgba(248, 113, 113, 0.16)'
              : color === '#fbbf24'
              ? 'rgba(234, 179, 8, 0.15)'
              : color === '#fb923c'
              ? 'rgba(249, 115, 22, 0.15)'
              : 'rgba(192, 132, 252, 0.15)',
          border: `1px solid ${color}`,
          borderRadius: '6px',
          padding: '2px 9px',
          color,
          fontWeight: 700,
          fontSize: '12.5px',
          cursor: 'pointer',
        }}
      >
        {fmt(n)}
      </button>
    );
  };

  return (
    <div
      className="fc-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        className="fc-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0f172a',
          color: '#f8fafc',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: drillFilter ? '1280px' : '980px',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.65)',
          transition: 'max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#f87171', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Current Month Attrition ({monthLabel}) ·{' '}
              {drillFilter?.buLabel && drillFilter.buLabel !== 'all'
                ? drillFilter.buLabel
                : selectedBu === 'all'
                ? 'All Business Units'
                : selectedBu}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: '20px' }}>
              {drillFilter
                ? `${typeLabels[drillFilter.type] || 'Exits'} — ${fmt(drilledEmployees.length)} ${drilledEmployees.length === 1 ? 'Employee' : 'Employees'}`
                : `${unitTitle} — ${fmt(totals.exits)} Exits (${totals.attritionPct.toFixed(1)}%)`}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {drillFilter && (
              <>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, dept, manager, reason..."
                  style={{
                    height: '34px',
                    width: '230px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(148, 163, 184, 0.32)',
                    background: 'rgba(15, 23, 42, 0.8)',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setDrillFilter(null);
                    setSearch('');
                  }}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: '1px solid rgba(56, 189, 248, 0.5)',
                    background: 'rgba(56, 189, 248, 0.14)',
                    color: '#38bdf8',
                    fontWeight: 700,
                    fontSize: '12.5px',
                    cursor: 'pointer',
                  }}
                >
                  ← Back to BU Summary
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              style={{
                background: 'rgba(148, 163, 184, 0.15)',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                borderRadius: '8px',
                color: 'inherit',
                width: '34px',
                height: '34px',
                fontSize: '18px',
                cursor: 'pointer',
              }}
            >
              &times;
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
          {/* 4 Clickable Summary Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            {summaryCards.map((c) => {
              const isSelectedCard =
                drillFilter &&
                drillFilter.type === c.key &&
                (drillFilter.buLabel === 'all' || !drillFilter.buLabel);
              return (
                <div
                  key={c.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSearch('');
                    setDrillFilter(isSelectedCard ? null : { buLabel: 'all', type: c.key });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSearch('');
                      setDrillFilter(isSelectedCard ? null : { buLabel: 'all', type: c.key });
                    }
                  }}
                  title={`Click to view ${c.label}`}
                  style={{
                    padding: '13px 15px',
                    borderRadius: '10px',
                    background: c.bg,
                    border: isSelectedCard ? `2px solid ${c.color}` : `1px solid ${c.border}`,
                    boxShadow: isSelectedCard ? `0 0 0 3px ${c.bg}` : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '5px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: c.color, letterSpacing: '0.03em' }}>
                      {c.label}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: 'rgba(0,0,0,0.25)',
                        color: c.color,
                      }}
                    >
                      {isSelectedCard ? 'Viewing' : 'List →'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ fontSize: '25px', color: c.color, lineHeight: 1.1 }}>{fmt(c.value)}</strong>
                    <span style={{ fontSize: '11.5px', fontWeight: 600, opacity: 0.85 }}>{c.sub}</span>
                  </div>
                  <div style={{ width: '100%', height: '5px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '3px', overflow: 'hidden', marginTop: '3px' }}>
                    <div style={{ width: `${Math.min(100, c.share)}%`, height: '100%', background: c.color, borderRadius: '3px', transition: 'width 680ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                  </div>
                </div>
              );
            })}
          </div>

          {!drillFilter ? (
            <>
              <p className="muted" style={{ margin: '0 0 10px', fontSize: '12.5px' }}>
                Attrition % = Exits ÷ Avg HC ({monthLabel}). Click any exit pill below to view the exited employee list:
              </p>
              <div className="table-scroll">
                <table className="bu-table" style={{ margin: 0, width: '100%', minWidth: '720px' }}>
                  <thead>
                    <tr>
                      <th>Business Unit</th>
                      <th className="n">Opening HC</th>
                      <th className="n" style={{ color: '#38bdf8' }}>Joiners</th>
                      <th className="n">Closing HC</th>
                      <th className="n" style={{ color: '#f87171' }}>Exits</th>
                      <th className="n" style={{ color: '#fbbf24' }}>Voluntary</th>
                      <th className="n" style={{ color: '#fb923c' }}>Involuntary</th>
                      <th className="n" style={{ color: '#c084fc' }}>≤90d</th>
                      <th className="n" style={{ color: '#fde047' }}>Attrition %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                          No attrition records published for this selection yet.
                        </td>
                      </tr>
                    ) : (
                      rows.map((r) => (
                        <tr key={r.label}>
                          <td style={{ fontWeight: 600 }}>{r.label}</td>
                          <td className="n">{fmt(r.openingHc)}</td>
                          <td className="n" style={{ color: '#38bdf8', fontWeight: 600 }}>{fmt(r.joiners)}</td>
                          <td className="n">{fmt(r.closingHc)}</td>
                          <td className="n">
                            {renderClickNum(
                              r.exits,
                              '#f87171',
                              () => setDrillFilter({ buLabel: r.label, type: 'all' }),
                              `View all ${monthLabel} exits in ${r.label}`
                            )}
                          </td>
                          <td className="n">
                            {renderClickNum(
                              r.voluntary,
                              '#fbbf24',
                              () => setDrillFilter({ buLabel: r.label, type: 'voluntary' }),
                              `View Voluntary exits in ${r.label}`
                            )}
                          </td>
                          <td className="n">
                            {renderClickNum(
                              r.involuntary,
                              '#fb923c',
                              () => setDrillFilter({ buLabel: r.label, type: 'involuntary' }),
                              `View Involuntary exits in ${r.label}`
                            )}
                          </td>
                          <td className="n">
                            {renderClickNum(
                              r.infant,
                              '#c084fc',
                              () => setDrillFilter({ buLabel: r.label, type: 'infant' }),
                              `View ≤90d exits in ${r.label}`
                            )}
                          </td>
                          <td
                            className="n"
                            style={{
                              fontWeight: 800,
                              color:
                                r.attritionPct >= 15
                                  ? '#f87171'
                                  : r.attritionPct >= 8
                                  ? '#fbbf24'
                                  : '#34d399',
                            }}
                          >
                            {r.attritionPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr
                      style={{
                        fontWeight: 800,
                        background: '#1e293b',
                        color: '#f8fafc',
                        borderTop: '2px solid rgba(248, 113, 113, 0.45)',
                      }}
                    >
                      <td style={{ background: 'transparent', color: 'inherit' }}>Total</td>
                      <td className="n" style={{ background: 'transparent' }}>{fmt(totals.openingHc)}</td>
                      <td className="n" style={{ background: 'transparent', color: '#38bdf8' }}>{fmt(totals.joiners)}</td>
                      <td className="n" style={{ background: 'transparent' }}>{fmt(totals.closingHc)}</td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          totals.exits,
                          '#f87171',
                          () => setDrillFilter({ buLabel: 'all', type: 'all' }),
                          `View all ${monthLabel} exits`
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          totals.voluntary,
                          '#fbbf24',
                          () => setDrillFilter({ buLabel: 'all', type: 'voluntary' }),
                          'View all Voluntary exits'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          totals.involuntary,
                          '#fb923c',
                          () => setDrillFilter({ buLabel: 'all', type: 'involuntary' }),
                          'View all Involuntary exits'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent' }}>
                        {renderClickNum(
                          totals.infant,
                          '#c084fc',
                          () => setDrillFilter({ buLabel: 'all', type: 'infant' }),
                          'View all ≤90d exits'
                        )}
                      </td>
                      <td className="n" style={{ background: 'transparent', color: '#fde047' }}>
                        {totals.attritionPct.toFixed(1)}%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : (
            <div className="table-scroll">
              {drilledEmployees.length === 0 ? (
                <p className="muted" style={{ textAlign: 'center', padding: '28px 0' }}>
                  No exited employees match this filter.
                </p>
              ) : (
                <table className="jobs" style={{ margin: 0, width: '100%' }}>
                  <thead>
                    <tr>
                      <th>Emp ID</th>
                      <th>Employee Name</th>
                      <th>Business Unit</th>
                      <th>Department</th>
                      <th>Designation</th>
                      <th>Direct Manager</th>
                      <th>DOJ</th>
                      <th>Exit Date</th>
                      <th>Tenure</th>
                      <th>Exit Type</th>
                      <th>Salary Bracket</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drilledEmployees.map((emp, idx) => {
                      const isInvol = emp.exitType === 'Involuntary';
                      return (
                        <tr key={`${emp.empId || 'e'}-${emp.fullName || 'n'}-${idx}`}>
                          <td className="mono" style={{ fontWeight: 700, color: '#38bdf8', whiteSpace: 'nowrap' }}>
                            {emp.empId || '—'}
                          </td>
                          <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{emp.fullName || '—'}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{emp.businessUnit || '—'}</td>
                          <td>{emp.department || '—'}</td>
                          <td>{emp.designation || '—'}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {emp.directManager || '—'}
                            {emp.managerBand && (
                              <span
                                style={{
                                  marginLeft: '6px',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  background: 'rgba(16, 185, 129, 0.16)',
                                  border: '1px solid rgba(16, 185, 129, 0.4)',
                                  color: '#6ee7b7',
                                }}
                              >
                                {emp.managerBand}
                              </span>
                            )}
                          </td>
                          <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                            {formatReadableIsoDate(emp.doj)}
                          </td>
                          <td className="mono" style={{ whiteSpace: 'nowrap', color: '#fca5a5', fontWeight: 600 }}>
                            {formatReadableIsoDate(emp.exitDate)}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {emp.tenureDays !== null && emp.tenureDays !== undefined
                              ? `${fmt(emp.tenureDays)}d`
                              : '—'}
                            {emp.tenureDays !== null && emp.tenureDays !== undefined && emp.tenureDays <= 90 && (
                              <span
                                style={{
                                  marginLeft: '5px',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  fontSize: '9.5px',
                                  fontWeight: 700,
                                  background: 'rgba(192, 132, 252, 0.2)',
                                  color: '#e9d5ff',
                                }}
                              >
                                ≤90d
                              </span>
                            )}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                background: isInvol ? 'rgba(249, 115, 22, 0.16)' : 'rgba(234, 179, 8, 0.15)',
                                border: isInvol
                                  ? '1px solid rgba(249, 115, 22, 0.45)'
                                  : '1px solid rgba(234, 179, 8, 0.45)',
                                color: isInvol ? '#fdba74' : '#fde047',
                              }}
                            >
                              {emp.exitType || 'Voluntary'}
                            </span>
                          </td>
                          <td style={{ whiteSpace: 'nowrap', color: '#c4b5fd', fontWeight: 600 }}>
                            {emp.salaryBracket || '—'}
                          </td>
                          <td>{emp.deactivationReason || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
/* ---------- Candidate Details Modal (Updated with Department, CTC Details & % Increment) ---------- */

function CandidateModal({ modalData, onClose }) {
  const [showAllCandidates, setShowAllCandidates] = useState(false);

  useEffect(() => {
    setShowAllCandidates(false);
  }, [modalData]);

  if (!modalData) return null;

  const { title, subtitle, candidates = [], metricType } = modalData;
  const filteredCandidates = candidates.filter((c) => matchesMetric(c, metricType));
  const listToShow = showAllCandidates ? candidates : filteredCandidates;

  const calculateIncrement = (prev, offered) => {
    const p = parseFloat(String(prev ?? '').replace(/,/g, '').replace(/[^\d.-]/g, '')) || 0;
    const o = parseFloat(String(offered ?? '').replace(/,/g, '').replace(/[^\d.-]/g, '')) || 0;
    if (p <= 0 || o <= 0) return '—';
    const inc = ((o - p) / p) * 100;
    return `${inc >= 0 ? '+' : ''}${inc.toFixed(1)}%`;
  };

  return (
    <div
      className="fc-modal-backdrop"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
    >
      <div
        className="fc-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'var(--modal-bg, #0f172a)', color: 'var(--text-color, #f8fafc)', border: '1px solid rgba(255, 255, 255, 0.18)', borderRadius: '12px', width: '100%', maxWidth: '1360px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 16px 40px rgba(0, 0, 0, 0.65)' }}
      >
        <div style={{ padding: '18px 22px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#eab308', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {METRIC_LABELS[metricType] || 'Candidates'} ({filteredCandidates.length}) · {subtitle}
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: '18px' }}>{title}</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {candidates.length > filteredCandidates.length && (
              <button type="button" onClick={() => setShowAllCandidates(!showAllCandidates)} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: 'inherit', fontSize: '12px', cursor: 'pointer' }}>
                {showAllCandidates ? `Show ${METRIC_LABELS[metricType]} only (${filteredCandidates.length})` : `Show all (${candidates.length})`}
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close modal" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', color: 'inherit', width: '34px', height: '34px', fontSize: '18px', cursor: 'pointer' }}>&times;</button>
          </div>
        </div>

        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1 }}>
          {listToShow.length === 0 ? (
            <p className="muted" style={{ textAlign: 'center', padding: '24px 0' }}>No candidates match <b>{METRIC_LABELS[metricType]}</b> for this selection.</p>
          ) : (
            <div className="table-scroll">
              <table className="jobs" style={{ margin: 0, width: '100%' }}>
                <thead>
                  <tr>
                    <th>Job ID</th>
                    <th>Job Name</th>
                    <th>Candidate Name</th>
                    <th>Contact Number</th>
                    <th>Email ID</th>
                    <th>Status</th>
                    <th>Recruiter</th>
                    <th>Offer Date</th>
                    <th>Joining Date</th>
                    <th>Channel / Source</th>
                    <th>Department</th>
                    <th>CTC Details (Prev → Offered)</th>
                    <th>% Increment</th>
                    <th>Reporting Manager</th>
                  </tr>
                </thead>
                <tbody>
                  {listToShow.map((c, idx) => {
                    const detail = c._detail || {};
                    const deptRaw = detail.department || c.department || '';
                    const department = deptRaw && deptRaw !== '—' ? deptRaw : (c.jobDepartment || c.businessUnit || '—');
                    const prevCtc = detail.previousCtc || c.previousCtc || '';
                    const offeredCtc = detail.offeredCtc || c.offeredCtc || '';
                    const rawIncrementPct = detail.incrementPct !== undefined && detail.incrementPct !== null
                      ? detail.incrementPct
                      : c.incrementPct;

                    const incrementStr =
                      rawIncrementPct !== null && rawIncrementPct !== undefined
                        ? `${Number(rawIncrementPct) > 0 ? '+' : ''}${rawIncrementPct}%`
                        : calculateIncrement(prevCtc, offeredCtc);

                    const channelVal = detail.channel || c.channel || '';
                    const sourceVal = detail.source || c.source || '';
                    const channelSourceText =
                      [channelVal, sourceVal].filter((x) => x && x !== '—').join(' · ') || '—';

                    const reportingManager = detail.manager || c.manager || '—';

                    return (
                      <tr key={`${c.jobId || 'j'}-${c.email || c.name || 'cand'}-${idx}`}>
                        <td className="mono">{c.jobId || '—'}</td>
                        <td>{detail.jobName || c.jobName || c.role || '—'}</td>
                        <td style={{ fontWeight: 600 }}>{detail.name || c.name || '—'}</td>
                        <td className="mono">{detail.phone || c.phone || '—'}</td>
                        <td>{detail.email || c.email || '—'}</td>
                        <td><StatusBadge status={detail.finalStatus || detail.status || c.finalStatus || c.status} /></td>
                        <td>{detail.recruiter || c.recruiter || '—'}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>{detail.offerDate || c.offerDate || '—'}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>{detail.joiningDate || c.joiningDate || '—'}</td>
                        <td>{channelSourceText}</td>
                        <td>{department}</td>
                        <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                          {prevCtc || offeredCtc ? `${prevCtc || '—'} → ${offeredCtc || '—'}` : '—'}
                        </td>
                        <td
                          style={{
                            color: incrementStr.startsWith('+')
                              ? '#4ade80'
                              : incrementStr.startsWith('-')
                              ? '#f87171'
                              : 'inherit',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {incrementStr}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>{reportingManager}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Month-on-Month Line Chart ---------- */

function MomLineChart({ series, selectedBu, onSelectPoint }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const chartWrapRef = useRef(null);
  const [measuredWidth, setMeasuredWidth] = useState(1120);

  const chartData = useMemo(() => {
    if (!Array.isArray(series) || series.length === 0) return [];
    return series.map((item) => {
      if (selectedBu === 'all') {
        return {
          month: item.month,
          label: formatYearMonth(item.month),
          offered: item.offered || 0,
          joined: item.joined || 0,
          offeredCandidates: item.offeredCandidates || [],
          joinedCandidates: item.joinedCandidates || [],
        };
      }
      const buStats = (item.byBu && item.byBu[selectedBu]) || { offered: 0, joined: 0 };
      return {
        month: item.month,
        label: formatYearMonth(item.month),
        offered: buStats.offered || 0,
        joined: buStats.joined || 0,
        offeredCandidates: (item.offeredCandidates || []).filter((c) => c.businessUnit === selectedBu),
        joinedCandidates: (item.joinedCandidates || []).filter((c) => c.businessUnit === selectedBu),
      };
    });
  }, [series, selectedBu]);

  const totals = useMemo(() => {
    let offered = 0;
    let joined = 0;
    for (const d of chartData) {
      offered += d.offered;
      joined += d.joined;
    }
    const ratio = offered > 0 ? Math.round((joined / offered) * 1000) / 10 : 0;
    return { offered, joined, ratio };
  }, [chartData]);

  useEffect(() => {
    const el = chartWrapRef.current;
    if (!el) return;

    const syncWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width || el.clientWidth);
      if (w > 0) setMeasuredWidth(w);
    };

    syncWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', syncWidth);
    return () => window.removeEventListener('resize', syncWidth);
  }, [chartData.length]);

  if (!chartData.length) {
    return (
      <section className="panel" style={{ marginTop: '24px', padding: '20px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(128,128,128,0.2)' }}>
        <h2 style={{ marginTop: 0 }}>Month-on-Month Offered vs. Joined</h2>
        <p className="muted">No historical/live MoM data found yet.</p>
      </section>
    );
  }

  // Stretch to container width, and widen only if months get very dense (>18 months)
  const width = Math.max(measuredWidth - 8, chartData.length > 18 ? chartData.length * 64 : 0);
  const height = 300;
  const padL = 46;
  const padR = 28;
  const padT = 36;
  const padB = 46;
  const plotW = Math.max(240, width - padL - padR);
  const plotH = Math.max(120, height - padT - padB);

  // Auto-adjust Y ceiling & step count smoothly as new months/peaks arrive
  const maxVal = Math.max(5, ...chartData.flatMap((d) => [Number(d.offered || 0), Number(d.joined || 0)]));
  const yTicks = maxVal > 120 ? 6 : 5;
  const stepVal = Math.ceil(maxVal / yTicks);
  const yMax = stepVal * yTicks;

  const getX = (i) => (chartData.length <= 1 ? padL + plotW / 2 : padL + (i / (chartData.length - 1)) * plotW);
  const getY = (val) => padT + plotH - (Number(val || 0) / yMax) * plotH;

  const offeredPoints = chartData.map((d, i) => `${getX(i)},${getY(d.offered)}`).join(' ');
  const joinedPoints = chartData.map((d, i) => `${getX(i)},${getY(d.joined)}`).join(' ');

  const gridColor = 'rgba(255,255,255,0.09)';
  const axisTextColor = '#94a3b8';

  return (
    <section
      className="panel"
      style={{
        marginTop: '24px',
        padding: '22px',
        borderRadius: '12px',
        background: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        maxWidth: '100%',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '18px' }}>
        <div>
          <p className="kicker" style={{ marginBottom: '4px' }}>Offered &amp; Joining Trend</p>
          <h2 style={{ margin: 0 }}>Month-on-Month Offered vs. Joined</h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '13px' }}>
            {selectedBu === 'all' ? 'All Business Units' : selectedBu} · Click any dot to view candidates for that month
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '8px 14px', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.35)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#38bdf8', display: 'block', fontWeight: 600 }}>Total Offered</span>
            <strong style={{ fontSize: '18px', color: '#38bdf8' }}><CountUpNum value={totals.offered} /></strong>
          </div>
          <div style={{ padding: '8px 14px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#10b981', display: 'block', fontWeight: 600 }}>Total Joined</span>
            <strong style={{ fontSize: '18px', color: '#10b981' }}><CountUpNum value={totals.joined} /></strong>
          </div>
          <div style={{ padding: '8px 14px', borderRadius: '8px', background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.35)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#eab308', display: 'block', fontWeight: 600 }}>Joining Ratio</span>
            <strong style={{ fontSize: '18px', color: '#eab308' }}><CountUpNum value={totals.ratio} decimals={1} suffix="%" /></strong>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '10px', fontSize: '13px', fontWeight: 600 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#38bdf8' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#38bdf8', display: 'inline-block' }} />
          Offered
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#10b981' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
          Joined
        </span>
      </div>

      <div
        ref={chartWrapRef}
        className="table-scroll"
        style={{ width: '100%', maxWidth: '100%', overflowX: 'auto' }}
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ display: 'block', width: '100%', height: `${height}px` }}
        >
          {Array.from({ length: yTicks + 1 }, (_, idx) => {
            const val = idx * stepVal;
            const y = getY(val);
            return (
              <g key={idx}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke={gridColor} strokeDasharray={idx === 0 ? undefined : '4 4'} strokeWidth="1" />
                <text x={padL - 10} y={y + 4} textAnchor="end" fill={axisTextColor} fontSize="11">{val}</text>
              </g>
            );
          })}

          <polyline fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={offeredPoints} />
          <polyline fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={joinedPoints} />

          {chartData.map((d, i) => {
            const x = getX(i);
            const yOff = getY(d.offered);
            const yJoin = getY(d.joined);
            const isHovered = hoverIdx === i;

            return (
              <g key={d.month} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
                {isHovered && <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="rgba(234, 179, 8, 0.5)" strokeWidth="1.5" strokeDasharray="3 3" />}
                <text x={x} y={height - 14} textAnchor="middle" fill={isHovered ? '#eab308' : axisTextColor} fontSize="11" fontWeight={isHovered ? '700' : '500'}>{d.label}</text>

                <circle cx={x} cy={yOff} r={isHovered ? 6 : 4.5} fill="#38bdf8" stroke="#0f172a" strokeWidth="2" onClick={() => d.offered > 0 && onSelectPoint(d.label, d.offeredCandidates, 'momOffered')} />
                {d.offered > 0 && (
                  <text x={x} y={yOff - 10} textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700" onClick={() => d.offered > 0 && onSelectPoint(d.label, d.offeredCandidates, 'momOffered')}>{d.offered}</text>
                )}

                <circle cx={x} cy={yJoin} r={isHovered ? 6 : 4.5} fill="#10b981" stroke="#0f172a" strokeWidth="2" onClick={() => d.joined > 0 && onSelectPoint(d.label, d.joinedCandidates, 'momJoined')} />
                {d.joined > 0 && (
                  <text x={x} y={yJoin + 18} textAnchor="middle" fill="#10b981" fontSize="11" fontWeight="700" onClick={() => d.joined > 0 && onSelectPoint(d.label, d.joinedCandidates, 'momJoined')}>{d.joined}</text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

/* ---------- Option 6: Header Conversion Ticker Group (Current Month vs. Overall / FY25-26 / FY26-27) ---------- */

function getFyForYm_(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return 'fy26_27';
  const [y, m] = ym.split('-').map(Number);
  // Indian FY runs April (04) to March (03)
  if (y === 2025 || (y === 2026 && m <= 3)) {
    return 'fy25_26';
  }
  return 'fy26_27';
}

function shortMonthLabel_(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return '—';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_NAMES[(m - 1) % 12]} ’${String(y).slice(-2)}`;
}

function ConversionTickerGroup({
  funnelAnalytics,
  attritionData,
  unitKey = 'overall',
  selectedBu = 'all',
  onJumpToFunnel,
  onOpenAttrition,
}) {
  const currCalendarYm = useMemo(() => todayIST().slice(0, 7), []);
  // Benchmark to compare Current Month against: 'overall' | 'fy25_26' | 'fy26_27'
  const [benchmarkScope, setBenchmarkScope] = useState('overall');

  const monthlyMap = useMemo(() => {
    if (!funnelAnalytics) return {};
    if (selectedBu === 'all') return funnelAnalytics.byMonth || {};
    return (funnelAnalytics.byBu && funnelAnalytics.byBu[selectedBu]) || {};
  }, [funnelAnalytics, selectedBu]);

  const metrics = useMemo(() => {
    const currBucket = (monthlyMap && monthlyMap[currCalendarYm]) || {};
    const currTotals = {
      resumeShortlist: Number(currBucket.resumeShortlist || 0),
      offered: Number(currBucket.offered || 0),
      joined: Number(currBucket.joined || 0),
    };

    const benchTotals = { resumeShortlist: 0, offered: 0, joined: 0 };

    Object.entries(monthlyMap || {}).forEach(([ym, bucket]) => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      if (benchmarkScope === 'overall' || getFyForYm_(ym) === benchmarkScope) {
        benchTotals.resumeShortlist += Number(bucket?.resumeShortlist || 0);
        benchTotals.offered += Number(bucket?.offered || 0);
        benchTotals.joined += Number(bucket?.joined || 0);
      }
    });

    const buildRatio = (cNum, cDen, bNum, bDen) => {
      const currRate = cDen > 0 ? (cNum / cDen) * 100 : null;
      const benchRate = bDen > 0 ? (bNum / bDen) * 100 : null;
      const diffPp =
        currRate !== null && benchRate !== null ? currRate - benchRate : null;
      return { cNum, cDen, bNum, bDen, currRate, benchRate, diffPp };
    };

    return {
      resumeToOffer: buildRatio(
        currTotals.offered,
        currTotals.resumeShortlist,
        benchTotals.offered,
        benchTotals.resumeShortlist
      ),
      offerToJoin: buildRatio(
        currTotals.joined,
        currTotals.offered,
        benchTotals.joined,
        benchTotals.offered
      ),
    };
  }, [monthlyMap, currCalendarYm, benchmarkScope]);

  // Monthly Attrition %: Current Month (Exits ÷ Avg HC) vs Benchmark Monthly Avg %
  const attritionMetrics = useMemo(() => {
    const records = Array.isArray(attritionData?.records) ? attritionData.records : [];
    const scoped = records.filter((r) => {
      if (unitKey && unitKey !== 'overall' && r.unitKey && r.unitKey !== unitKey) return false;
      if (selectedBu && selectedBu !== 'all' && r.businessUnit !== selectedBu) return false;
      return true;
    });

    const endYm = currCalendarYm >= '2025-06' ? currCalendarYm : '2025-06';
    const allMonths = generateMonthSequence('2025-06', endYm);
    if (allMonths.length === 0 || scoped.length === 0) {
      return { currRate: null, benchRate: null, diffPp: null, currExits: 0, currAvgHc: 0, benchMonths: 0 };
    }

    const startYm = allMonths[0];
    const monthSet = new Set(allMonths);
    let runningHc = 0;
    const joinersByYm = {};
    const exitsByYm = {};

    scoped.forEach((r) => {
      const joinedBefore = !r.dojYm || r.dojYm < startYm;
      const exitedBefore = Boolean(r.isExited && r.exitYm && r.exitYm < startYm);
      if (joinedBefore && !exitedBefore) runningHc++;

      if (r.dojYm && monthSet.has(r.dojYm)) {
        joinersByYm[r.dojYm] = (joinersByYm[r.dojYm] || 0) + 1;
      }
      if (r.isExited && r.exitYm && monthSet.has(r.exitYm)) {
        exitsByYm[r.exitYm] = (exitsByYm[r.exitYm] || 0) + 1;
      }
    });

    const monthlyStats = allMonths.map((ym) => {
      const openingHc = runningHc;
      const joiners = joinersByYm[ym] || 0;
      const exits = exitsByYm[ym] || 0;
      const closingHc = Math.max(0, openingHc + joiners - exits);
      const avgHc = (openingHc + closingHc) / 2;
      runningHc = closingHc;
      return {
        ym,
        exits,
        avgHc,
        rate: avgHc > 0 ? (exits / avgHc) * 100 : null,
      };
    });

    const currRow = monthlyStats.find((m) => m.ym === currCalendarYm) || null;
    const benchRows = monthlyStats.filter(
      (m) => m.rate !== null && (benchmarkScope === 'overall' || getFyForYm_(m.ym) === benchmarkScope)
    );

    const currRate = currRow ? currRow.rate : null;
    const benchRate =
      benchRows.length > 0
        ? benchRows.reduce((sum, m) => sum + m.rate, 0) / benchRows.length
        : null;
    const diffPp =
      currRate !== null && benchRate !== null ? currRate - benchRate : null;

    return {
      currRate,
      benchRate,
      diffPp,
      currExits: currRow ? currRow.exits : 0,
      currAvgHc: currRow ? currRow.avgHc : 0,
      benchMonths: benchRows.length,
    };
  }, [attritionData, unitKey, selectedBu, currCalendarYm, benchmarkScope]);

  const benchLabel =
    benchmarkScope === 'fy25_26'
      ? 'FY25-26'
      : benchmarkScope === 'fy26_27'
      ? 'FY26-27'
      : 'Overall';

  const currMonthText = shortMonthLabel_(currCalendarYm);

  const renderBadge = ({ title, m, tooltip, onClick, invertDelta = false }) => {
    const hasCurr = m.currRate !== null;
    const hasBench = m.benchRate !== null;
    const hasDelta = m.diffPp !== null;
    const isUp = hasDelta && m.diffPp > 0;
    const isFlat = hasDelta && Math.abs(m.diffPp) < 0.05;
    const isGood = hasDelta && (invertDelta ? m.diffPp <= 0 : m.diffPp >= 0);
    const deltaColor = !hasDelta || isFlat ? '#94a3b8' : isGood ? '#10b981' : '#f87171';

    const deltaText = !hasDelta
      ? '—'
      : isFlat
      ? '0.0%'
      : `${isUp ? '+' : ''}${m.diffPp.toFixed(1)}% ${isUp ? '↑' : '↓'}`;
    const compareText = hasBench
      ? `vs ${benchLabel} ${m.benchRate.toFixed(1)}%`
      : `vs ${benchLabel} —`;

    return (
      <button
        type="button"
        onClick={onClick}
        title={tooltip}
        className="opt6-ticker-badge"
      >
        <div className="opt6-ticker-top">
          <span className="opt6-ticker-label">{title}</span>
          <span className="opt6-ticker-delta" style={{ color: deltaColor }}>
            {deltaText}
          </span>
        </div>
        <div className="opt6-ticker-bottom">
          <span className="opt6-ticker-main">
            <strong className="opt6-ticker-val">
              {hasCurr ? <CountUpNum value={m.currRate} decimals={1} suffix="%" /> : '—'}
            </strong>
            <span className="opt6-ticker-unit">{currMonthText}</span>
          </span>
          <span className="opt6-ticker-prev">{compareText}</span>
        </div>
      </button>
    );
  };

  const makeConvTooltip = (m, numLabel, denLabel) => {
    const rateText = m.currRate !== null ? `${m.currRate.toFixed(1)}%` : '—';
    const benchText = m.benchRate !== null ? `${m.benchRate.toFixed(1)}%` : '—';
    return [
      `Current (${currMonthText}): ${fmt(m.cNum)} ${numLabel} / ${fmt(m.cDen)} ${denLabel} (${rateText})`,
      `${benchLabel}: ${fmt(m.bNum)} ${numLabel} / ${fmt(m.bDen)} ${denLabel} (${benchText})`,
      m.diffPp !== null ? `Diff vs ${benchLabel}: ${m.diffPp > 0 ? '+' : ''}${m.diffPp.toFixed(1)} pp` : null,
      'Click to jump to Stage-Wise Funnel',
    ]
      .filter(Boolean)
      .join(' · ');
  };

  const attritionTooltip = [
    `Current (${currMonthText}): ${fmt(attritionMetrics.currExits)} exits / ${formatHcNum(attritionMetrics.currAvgHc)} avg HC (${
      attritionMetrics.currRate !== null ? `${attritionMetrics.currRate.toFixed(1)}%` : '—'
    })`,
    `${benchLabel} Avg: ${
      attritionMetrics.benchRate !== null
        ? `${attritionMetrics.benchRate.toFixed(1)}%/mo (${attritionMetrics.benchMonths} mos)`
        : '—'
    }`,
    attritionMetrics.diffPp !== null
      ? `Diff vs ${benchLabel}: ${attritionMetrics.diffPp > 0 ? '+' : ''}${attritionMetrics.diffPp.toFixed(1)} pp`
      : null,
    'Click to view Attrition breakdown',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="opt6-ticker-shell" aria-label="Current month vs Overall and FY conversion and attrition tickers">
      {renderBadge({
        title: 'RESUME SHORTLIST → OFFER',
        m: metrics.resumeToOffer,
        tooltip: makeConvTooltip(metrics.resumeToOffer, 'offers', 'resume shortlists'),
        onClick: onJumpToFunnel,
      })}

      <div className="opt6-ticker-divider" />

      {renderBadge({
        title: 'OFFER → JOIN',
        m: metrics.offerToJoin,
        tooltip: makeConvTooltip(metrics.offerToJoin, 'joined', 'offered'),
        onClick: onJumpToFunnel,
      })}

      <div className="opt6-ticker-divider" />

      {renderBadge({
        title: 'ATTRITION RATE',
        m: attritionMetrics,
        tooltip: attritionTooltip,
        onClick: onOpenAttrition,
        invertDelta: true,
      })}

      <div className="opt6-ticker-divider" />

      <div className="opt6-ticker-controls" role="group" aria-label="Compare current month against">
        {[
          { id: 'overall', label: 'Overall' },
          { id: 'fy25_26', label: 'FY25-26' },
          { id: 'fy26_27', label: 'FY26-27' },
        ].map((item) => {
          const active = benchmarkScope === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setBenchmarkScope(item.id)}
              title={`Compare ${currMonthText} against ${item.label}`}
              style={{
                border: active
                  ? '1px solid rgba(16, 185, 129, 0.7)'
                  : '1px solid rgba(148, 163, 184, 0.2)',
                background: active ? '#059669' : 'rgba(255, 255, 255, 0.04)',
                color: active ? '#ffffff' : '#94a3b8',
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '5px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                textAlign: 'left',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
/* ---------- Sleek Modern Stage-Wise Recruitment Funnel & Joining Bifurcation Section ---------- */

const STAGE_ACCENTS = {
  'TA Round': { color: '#38bdf8', rgb: '56, 189, 248', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.32)' },
  '1st Round': { color: '#818cf8', rgb: '129, 140, 248', bg: 'rgba(129, 140, 248, 0.12)', border: 'rgba(129, 140, 248, 0.32)' },
  '2nd Round': { color: '#a78bfa', rgb: '167, 139, 250', bg: 'rgba(167, 139, 250, 0.12)', border: 'rgba(167, 139, 250, 0.32)' },
  '3rd Round': { color: '#f472b6', rgb: '244, 114, 182', bg: 'rgba(244, 114, 182, 0.12)', border: 'rgba(244, 114, 182, 0.32)' },
  'Offers': { color: '#eab308', rgb: '234, 179, 8', bg: 'rgba(234, 179, 8, 0.12)', border: 'rgba(234, 179, 8, 0.32)' },
  'Joining Stage': { color: '#10b981', rgb: '16, 185, 129', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.32)' },
  'Channel': { color: '#38bdf8', rgb: '56, 189, 248', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.32)' },
  'Source': { color: '#34d399', rgb: '52, 211, 153', bg: 'rgba(52, 211, 153, 0.12)', border: 'rgba(52, 211, 153, 0.32)' },
  'Employment Type': { color: '#60a5fa', rgb: '96, 165, 250', bg: 'rgba(96, 165, 250, 0.12)', border: 'rgba(96, 165, 250, 0.32)' },
  'Category': { color: '#c084fc', rgb: '192, 132, 252', bg: 'rgba(192, 132, 252, 0.12)', border: 'rgba(192, 132, 252, 0.32)' },
};

function MiniSparkline({ values = [], color = '#38bdf8', width = 66, height = 20 }) {
  const nums = values.map((v) => Number(v) || 0);
  const maxVal = Math.max(...nums, 0);
  if (nums.length < 2 || maxVal === 0) {
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
        <line x1="2" y1={height / 2} x2={width - 2} y2={height / 2} stroke="rgba(148, 163, 184, 0.25)" strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
    );
  }
  const minVal = Math.min(...nums);
  const span = Math.max(1, maxVal - minVal);
  const padX = 3;
  const padY = 3;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const pts = nums.map((v, idx) => {
    const x = padX + (idx / (nums.length - 1)) * plotW;
    const y = padY + plotH - ((v - minVal) / span) * plotH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lastPt = pts[pts.length - 1].split(',');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.join(' ')}
      />
      <circle cx={lastPt[0]} cy={lastPt[1]} r="2.2" fill={color} />
    </svg>
  );
}

function BifurcationDonut({ segments = [], total = 0 }) {
  const size = 122;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  let offsetAcc = 0;

  return (
    <div style={{ position: 'relative', width: `${size}px`, height: `${size}px`, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)', display: 'block' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={stroke}
        />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((seg) => {
              const frac = seg.value / total;
              const dashLen = Math.max(0, frac * circ - 1.5);
              const dashOffset = -offsetAcc * circ;
              offsetAcc += frac;
              return (
                <circle
                  key={seg.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${dashLen.toFixed(2)} ${circ.toFixed(2)}`}
                  strokeDashoffset={dashOffset.toFixed(2)}
                  strokeLinecap="butt"
                  style={{ transition: 'stroke-dasharray 760ms cubic-bezier(0.22, 1, 0.36, 1), stroke-dashoffset 760ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              );
            })}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <strong style={{ fontSize: '21px', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums', color: '#f8fafc' }}>
          <CountUpNum value={total} />
        </strong>
        <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 600, marginTop: '2px' }}>Joined</span>
      </div>
    </div>
  );
}

function RecruitmentFunnelAndBifurcationSection({
  funnelAnalytics,
  selectedBu,
}) {
  const [selectedRecruiter, setSelectedRecruiter] = useState('all');
  const [periodMode, setPeriodMode] = useState('fy26_27'); // 'fy26_27' | 'fy25_26' | 'all_from_jun25'
  const [viewMode, setViewMode] = useState('visual'); // 'visual' | 'table'
  const [visualMonth, setVisualMonth] = useState('all'); // 'all' | 'YYYY-MM'
  const [heatmapOn, setHeatmapOn] = useState(true);
  const [showEmptyMonths, setShowEmptyMonths] = useState(false);

  const [collapsedFunnel, setCollapsedFunnel] = useState({
    '2nd Round': true,
    '3rd Round': true,
    'Offers': true,
  });
  const [collapsedBif, setCollapsedBif] = useState({
    'Source': true,
    'Employment Type': true,
    'Category': true,
  });

  const recruitersList = useMemo(() => {
    const raw = funnelAnalytics?.recruiters || [];
    return Array.from(new Set(raw.filter((r) => r && norm(r) !== 'unassigned'))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [funnelAnalytics]);

  useEffect(() => {
    if (selectedRecruiter !== 'all' && !recruitersList.includes(selectedRecruiter)) {
      setSelectedRecruiter('all');
    }
  }, [recruitersList, selectedRecruiter]);

  const activeMonthlyMap = useMemo(() => {
    if (!funnelAnalytics) return {};
    if (selectedBu === 'all') {
      if (selectedRecruiter === 'all') {
        return funnelAnalytics.byMonth || {};
      }
      return (funnelAnalytics.byRecruiter && funnelAnalytics.byRecruiter[selectedRecruiter]) || {};
    }
    if (selectedRecruiter === 'all') {
      return (funnelAnalytics.byBu && funnelAnalytics.byBu[selectedBu]) || {};
    }
    return (
      (funnelAnalytics.byBuAndRecruiter &&
        funnelAnalytics.byBuAndRecruiter[selectedBu] &&
        funnelAnalytics.byBuAndRecruiter[selectedBu][selectedRecruiter]) ||
      {}
    );
  }, [funnelAnalytics, selectedBu, selectedRecruiter]);

  const fullPeriodMonths = useMemo(() => {
    if (periodMode === 'fy26_27') return generateMonthSequence('2026-04', '2027-03');
    if (periodMode === 'fy25_26') return generateMonthSequence('2025-06', '2026-03');
    return generateMonthSequence('2025-06', '2027-03');
  }, [periodMode]);

  const activeMonths = useMemo(() => {
    let lastActiveIdx = -1;
    for (let i = 0; i < fullPeriodMonths.length; i++) {
      const mObj = activeMonthlyMap[fullPeriodMonths[i]];
      if (mObj && ALL_FUNNEL_KEYS.some((k) => Number(mObj[k] || 0) > 0)) {
        lastActiveIdx = i;
      }
    }
    if (lastActiveIdx === -1) {
      const currYm = todayIST().slice(0, 7);
      const upToNow = fullPeriodMonths.filter((ym) => ym <= currYm);
      return upToNow.length > 0 ? upToNow : fullPeriodMonths.slice(0, 6);
    }
    return fullPeriodMonths.slice(0, lastActiveIdx + 1);
  }, [fullPeriodMonths, activeMonthlyMap]);

  const displayedMonths = showEmptyMonths ? fullPeriodMonths : activeMonths;

  useEffect(() => {
    if (visualMonth !== 'all' && !activeMonths.includes(visualMonth)) {
      setVisualMonth('all');
    }
  }, [activeMonths, visualMonth]);

  const ytdColumnLabel = useMemo(() => {
    if (periodMode === 'fy26_27') return 'YTD';
    if (periodMode === 'fy25_26') return 'FY 25–26';
    return 'Total';
  }, [periodMode]);

  const periodTagLabel = useMemo(() => {
    if (viewMode === 'visual' && visualMonth !== 'all') return formatYearMonth(visualMonth);
    if (periodMode === 'fy26_27') return 'FY 2026–27 YTD';
    if (periodMode === 'fy25_26') return 'FY 2025–26';
    return 'Jun ’25 – Mar ’27';
  }, [viewMode, visualMonth, periodMode]);

  const getCellVal = useCallback(
    (ym, metricKey) => {
      const mObj = activeMonthlyMap[ym];
      return mObj ? Number(mObj[metricKey] || 0) : 0;
    },
    [activeMonthlyMap]
  );

  const getRowSum = useCallback(
    (metricKey, monthsArr) => {
      const list = monthsArr || displayedMonths;
      return list.reduce((sum, ym) => sum + getCellVal(ym, metricKey), 0);
    },
    [displayedMonths, getCellVal]
  );

  // Aggregated metrics for Visual View (either full period YTD or single selected month)
  const visualTotals = useMemo(() => {
    const scope = visualMonth === 'all' ? activeMonths : [visualMonth];
    const totals = {};
    ALL_FUNNEL_KEYS.forEach((k) => {
      totals[k] = scope.reduce((s, ym) => s + getCellVal(ym, k), 0);
    });
    return totals;
  }, [visualMonth, activeMonths, getCellVal]);

  // Helper to format percentage safely
  const fmtPct = (num, den) => {
    if (!den || den <= 0) return '0.0%';
    return `${((num / den) * 100).toFixed(1)}%`;
  };

  // Channel & Ref/External Share helpers
  const computeChannelRefExtPct = (monthsArr) => {
    const empRef = getRowSum('chEmpReferral', monthsArr);
    const busRef = getRowSum('chBusReference', monthsArr);
    const ext = getRowSum('chExternal', monthsArr);
    const tot = getRowSum('chInternal', monthsArr) + getRowSum('chCampus', monthsArr) + empRef + busRef + ext;
    return tot > 0 ? `${(((empRef + busRef + ext) / tot) * 100).toFixed(1)}%` : '—';
  };

  const visualScopeMonths = visualMonth === 'all' ? activeMonths : [visualMonth];
  const refExtBannerPct =
    viewMode === 'visual'
      ? computeChannelRefExtPct(visualScopeMonths)
      : computeChannelRefExtPct(displayedMonths);

  // Funnel stages config for Visual View
  const funnelVisualStages = useMemo(() => {
    const t = visualTotals;
    const maxVal = Math.max(1, t.tof || 0, t.taShortlist || 0, t.resumeShortlist || 0);
    const barPct = (v) => (v > 0 ? Math.max(4, Math.min(100, Math.sqrt(v / maxVal) * 100)) : 0);

    const buildBadge = (num, den, basisLabel) => {
      if (!den || den <= 0) {
        return { convPct: null, isOver100: false, convTitle: basisLabel };
      }
      const rawPct = Math.round((num / den) * 1000) / 10;
      return {
        convPct: `${rawPct.toFixed(1)}%`,
        isOver100: rawPct > 100,
        convTitle: `${basisLabel}: ${fmt(num)} / ${fmt(den)}`,
      };
    };

    const r1OfferBase = (t.r1Shortlist || 0) > 0 ? t.r1Shortlist : (t.r1Tof || 0);
    const r1OfferLabel = (t.r1Shortlist || 0) > 0 ? 'R1 Shortlist → Offer' : 'R1 Interview → Offer';

    return [
      {
        key: 'tof',
        label: 'ToF',
        value: t.tof,
        widthPct: barPct(t.tof),
        gradient: 'linear-gradient(90deg, #0ea5e9 0%, #38bdf8 100%)',
        color: '#38bdf8',
        badgeBg: 'rgba(56, 189, 248, 0.16)',
        convPct: null,
        isOver100: false,
        convTitle: 'Top of Funnel baseline',
      },
      {
        key: 'taShortlist',
        label: 'TA Shortlist',
        value: t.taShortlist,
        widthPct: barPct(t.taShortlist),
        gradient: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)',
        color: '#38bdf8',
        badgeBg: 'rgba(56, 189, 248, 0.16)',
        ...buildBadge(t.taShortlist, t.tof, 'ToF → TA Shortlist'),
      },
      {
        key: 'resumeShortlist',
        label: 'Resume Shortlist',
        value: t.resumeShortlist,
        widthPct: barPct(t.resumeShortlist),
        gradient: 'linear-gradient(90deg, #0891b2 0%, #22d3ee 100%)',
        color: '#22d3ee',
        badgeBg: 'rgba(34, 211, 238, 0.16)',
        ...buildBadge(t.resumeShortlist, t.taShortlist, 'TA Shortlist → Resume Shortlist'),
      },
      {
        key: 'r1Tof',
        label: 'R1 Interview',
        value: t.r1Tof,
        widthPct: barPct(t.r1Tof),
        gradient: 'linear-gradient(90deg, #6366f1 0%, #818cf8 100%)',
        color: '#818cf8',
        badgeBg: 'rgba(129, 140, 248, 0.18)',
        ...buildBadge(t.r1Tof, t.resumeShortlist, 'Resume Shortlist → R1 Interview'),
        inlineStats: [
          { label: 'Shortlist', val: t.r1Shortlist },
          { label: 'Reject', val: t.r1Reject },
          { label: 'Not Rated', val: t.r1NotRated },
        ],
      },
      {
        key: 'r2Tof',
        label: 'R2 Interview',
        value: t.r2Tof,
        widthPct: barPct(t.r2Tof),
        gradient: 'linear-gradient(90deg, #7c3aed 0%, #a78bfa 100%)',
        color: '#a78bfa',
        badgeBg: 'rgba(167, 139, 250, 0.18)',
        ...buildBadge(t.r2Tof, t.r1Tof, 'R1 Interview → R2 Interview'),
        inlineStats: [
          { label: 'Shortlist', val: t.r2Shortlist },
          { label: 'Reject', val: t.r2Reject },
          { label: 'Not Rated', val: t.r2NotRated },
        ],
      },
      {
        key: 'r3Tof',
        label: 'R3 Interview',
        value: t.r3Tof,
        widthPct: barPct(t.r3Tof),
        gradient: 'linear-gradient(90deg, #db2777 0%, #f472b6 100%)',
        color: '#f472b6',
        badgeBg: 'rgba(244, 114, 182, 0.18)',
        convPct: null,
        isOver100: false,
        convTitle: 'R3 Interview',
        inlineStats: [
          { label: 'Shortlist', val: t.r3Shortlist },
          { label: 'Reject', val: t.r3Reject },
          { label: 'Not Rated', val: t.r3NotRated },
        ],
      },
      {
        key: 'offered',
        label: 'Offered',
        value: t.offered,
        widthPct: barPct(t.offered),
        gradient: 'linear-gradient(90deg, #ca8a04 0%, #facc15 100%)',
        color: '#eab308',
        badgeBg: 'rgba(234, 179, 8, 0.18)',
        ...buildBadge(t.offered, r1OfferBase, r1OfferLabel),
        inlineBadge:
          t.offeredCurrentJoining > 0
            ? { text: `Curr. Month Joining ${fmt(t.offeredCurrentJoining)}`, color: '#eab308', bg: 'rgba(234, 179, 8, 0.12)', border: 'rgba(234, 179, 8, 0.35)' }
            : null,
      },
      {
        key: 'joined',
        label: 'Joined',
        value: t.joined,
        widthPct: barPct(t.joined),
        gradient: 'linear-gradient(90deg, #059669 0%, #34d399 100%)',
        color: '#10b981',
        badgeBg: 'rgba(16, 185, 129, 0.18)',
        ...buildBadge(t.joined, t.offered, 'Offer → Join'),
        inlineBadge:
          t.offerDrop > 0
            ? { text: `Offer Drop ${fmt(t.offerDrop)}`, color: '#f87171', bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.4)' }
            : null,
      },
    ];
  }, [visualTotals]);

  // Conversion summary KPIs for right panel
  const conversionCards = useMemo(() => {
    const t = visualTotals;

    const buildTrend = (numKey, denKey) =>
      activeMonths.map((ym) => {
        const den = getCellVal(ym, denKey);
        return den > 0 ? (getCellVal(ym, numKey) / den) * 100 : 0;
      });

    return [
      {
        key: 'resumeToR1Shortlist',
        label: 'Resume Shortlist to R1 Shortlist',
        value: fmtPct(t.r1Shortlist, t.resumeShortlist),
        sub: `${fmt(t.r1Shortlist)} R1 shortlists of ${fmt(t.resumeShortlist)} resume shortlists`,
        color: '#22d3ee',
        bg: 'linear-gradient(135deg, rgba(8, 145, 178, 0.16) 0%, rgba(15, 23, 42, 0.65) 100%)',
        border: 'rgba(34, 211, 238, 0.32)',
        trend: buildTrend('r1Shortlist', 'resumeShortlist'),
      },
      {
        key: 'resumeToOffer',
        label: 'Resume Shortlist to Offer',
        value: fmtPct(t.offered, t.resumeShortlist),
        sub: `${fmt(t.offered)} offers from ${fmt(t.resumeShortlist)} resume shortlists`,
        color: '#818cf8',
        bg: 'linear-gradient(135deg, rgba(99, 102, 241, 0.16) 0%, rgba(15, 23, 42, 0.65) 100%)',
        border: 'rgba(129, 140, 248, 0.32)',
        trend: buildTrend('offered', 'resumeShortlist'),
      },
      {
        key: 'r1ShortlistToJoin',
        label: 'R1 Shortlist to Join',
        value: fmtPct(t.joined, t.r1Shortlist),
        sub: `${fmt(t.joined)} joined from ${fmt(t.r1Shortlist)} R1 shortlists`,
        color: '#38bdf8',
        bg: 'linear-gradient(135deg, rgba(2, 132, 199, 0.16) 0%, rgba(15, 23, 42, 0.65) 100%)',
        border: 'rgba(56, 189, 248, 0.35)',
        trend: buildTrend('joined', 'r1Shortlist'),
      },
      {
        key: 'offerToJoin',
        label: 'Offer to Join',
        value: fmtPct(t.joined, t.offered),
        sub: `${fmt(t.joined)} joined of ${fmt(t.offered)} offered · ${fmt(t.offerDrop)} dropped`,
        color: '#10b981',
        bg: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(15, 23, 42, 0.65) 100%)',
        border: 'rgba(16, 185, 129, 0.35)',
        trend: buildTrend('joined', 'offered'),
      },
    ];
  }, [visualTotals, activeMonths, getCellVal]);

  // Bifurcation visual card data
  const bifVisualData = useMemo(() => {
    const t = visualTotals;
    const channelItems = [
      { key: 'chInternal', label: 'Internal', value: t.chInternal || 0, color: '#3b82f6' },
      { key: 'chCampus', label: 'Campus', value: t.chCampus || 0, color: '#06b6d4' },
      { key: 'chEmpReferral', label: 'Employee Referral', value: t.chEmpReferral || 0, color: '#ec4899' },
      { key: 'chBusReference', label: 'Business Reference', value: t.chBusReference || 0, color: '#f59e0b' },
      { key: 'chExternal', label: 'External', value: t.chExternal || 0, color: '#10b981' },
    ];
    const channelTotal = channelItems.reduce((s, x) => s + x.value, 0);

    const sourceItems = [
      { key: 'srcNaukri', label: 'Naukri', value: t.srcNaukri || 0, color: '#38bdf8' },
      { key: 'srcLinkedin', label: 'LinkedIn', value: t.srcLinkedin || 0, color: '#60a5fa' },
      { key: 'srcIndeed', label: 'Indeed', value: t.srcIndeed || 0, color: '#818cf8' },
      { key: 'srcOthers', label: 'Others', value: t.srcOthers || 0, color: '#34d399' },
    ];
    const sourceTotal = sourceItems.reduce((s, x) => s + x.value, 0);

    const empItems = [
      { key: 'empFulltime', label: 'Fulltime', value: t.empFulltime || 0, color: '#3b82f6' },
      { key: 'empContract', label: 'Contract', value: t.empContract || 0, color: '#a855f7' },
      { key: 'empIntern', label: 'Intern', value: t.empIntern || 0, color: '#ec4899' },
    ];
    const empTotal = empItems.reduce((s, x) => s + x.value, 0);

    const catItems = [
      { key: 'catA', label: 'Category A', value: t.catA || 0, color: '#a855f7' },
      { key: 'catB', label: 'Category B', value: t.catB || 0, color: '#c084fc' },
      { key: 'catC', label: 'Category C', value: t.catC || 0, color: '#818cf8' },
    ];
    const catTotal = catItems.reduce((s, x) => s + x.value, 0);

    return {
      channelItems,
      channelTotal,
      sourceItems,
      sourceTotal,
      empItems,
      empTotal,
      catItems,
      catTotal,
    };
  }, [visualTotals]);

  // Collapse / Expand all helpers for Monthly Table
  const anyFunnelCollapsed = FUNNEL_STAGE_GROUPS.some((g) => collapsedFunnel[g.stage]);
  const toggleAllFunnelRounds = () => {
    if (anyFunnelCollapsed) {
      setCollapsedFunnel({});
    } else {
      setCollapsedFunnel({ '2nd Round': true, '3rd Round': true, 'Offers': true });
    }
  };

  const anyBifCollapsed = BIFURCATION_GROUPS.some((g) => collapsedBif[g.stage]);
  const toggleAllBifGroups = () => {
    if (anyBifCollapsed) {
      setCollapsedBif({});
    } else {
      setCollapsedBif({ Source: true, 'Employment Type': true, Category: true });
    }
  };

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const subCardBg = 'rgba(15, 23, 42, 0.16)';
  const borderColor = 'rgba(255, 255, 255, 0.1)';
  const rowBorder = '1px solid rgba(255, 255, 255, 0.055)';
  const textColor = '#f1f5f9';
  const mutedColor = '#94a3b8';
  const stickyBg = '#0d1526';
  const headerBg = 'rgba(30, 41, 59, 0.78)';

  const renderMonthlyFunnelTable = () => (
    <div
      data-motion="reveal"
      style={{
        borderRadius: '12px',
        background: subCardBg,
        border: `1px solid ${borderColor}`,
        overflow: 'hidden',
        marginBottom: '20px',
      }}
    >
      <div
        style={{
          padding: '13px 18px',
          borderBottom: `1px solid ${borderColor}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          background: 'rgba(255,255,255,0.02)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-0.01em' }}>
            Stage-Wise Recruitment Funnel
          </h3>
          <span style={{ fontSize: '12px', color: mutedColor, fontWeight: 500 }}>
            · TA Round, Interviews (R1–R3), Offers &amp; Joinings
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowEmptyMonths((p) => !p)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: `1px solid ${showEmptyMonths ? 'rgba(234, 179, 8, 0.5)' : borderColor}`,
              background: showEmptyMonths ? 'rgba(234, 179, 8, 0.12)' : 'rgba(255,255,255,0.04)',
              color: showEmptyMonths ? '#fde047' : mutedColor,
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {showEmptyMonths ? 'All Months' : 'Active Months'}
          </button>

          <button
            type="button"
            onClick={toggleAllFunnelRounds}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: `1px solid ${borderColor}`,
              background: 'rgba(255,255,255,0.04)',
              color: '#cbd5e1',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {anyFunnelCollapsed ? 'Expand All Rounds' : 'Collapse Rounds'}
          </button>

          <button
            type="button"
            onClick={() => setHeatmapOn((p) => !p)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: `1px solid ${heatmapOn ? 'rgba(56, 189, 248, 0.5)' : borderColor}`,
              background: heatmapOn ? 'rgba(56, 189, 248, 0.14)' : 'rgba(255,255,255,0.04)',
              color: heatmapOn ? '#38bdf8' : mutedColor,
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Heatmap: {heatmapOn ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div className="table-scroll" style={{ width: '100%', maxWidth: '100%', overflowX: 'auto' }}>
        <table className="sleek-funnel-table" style={{ minWidth: `${340 + displayedMonths.length * 72}px` }}>
          <thead>
            <tr>
              <th
                style={{
                  textAlign: 'left',
                  paddingLeft: '18px',
                  position: 'sticky',
                  left: 0,
                  zIndex: 3,
                  background: '#162033',
                  minWidth: '220px',
                }}
              >
                Stage / Metric
              </th>
              {displayedMonths.map((ym) => (
                <th key={ym} style={{ textAlign: 'right' }}>
                  {formatYearMonth(ym)}
                </th>
              ))}
              <th style={{ textAlign: 'right', minWidth: '88px', color: '#38bdf8' }}>{ytdColumnLabel}</th>
              <th style={{ textAlign: 'center', paddingRight: '16px', minWidth: '86px' }}>Trend</th>
            </tr>
          </thead>
          <tbody>
            {FUNNEL_STAGE_GROUPS.map((group) => {
              const accent = STAGE_ACCENTS[group.stage] || STAGE_ACCENTS['TA Round'];
              const isCollapsed = Boolean(collapsedFunnel[group.stage]);
              const primaryRow = group.rows[0];
              const primaryVals = displayedMonths.map((ym) => getCellVal(ym, primaryRow.key));
              const primaryYtd = primaryVals.reduce((a, b) => a + b, 0);

              return (
                <Fragment key={group.stage}>
                  <tr
                    className="stage-band-row"
                    onClick={() =>
                      setCollapsedFunnel((prev) => ({
                        ...prev,
                        [group.stage]: !prev[group.stage],
                      }))
                    }
                    style={{ cursor: 'pointer' }}
                    title={isCollapsed ? `Expand ${group.stage}` : `Collapse ${group.stage}`}
                  >
                    <td
                      style={{
                        position: 'sticky',
                        left: 0,
                        zIndex: 2,
                        background: isCollapsed ? '#111b2e' : stickyBg,
                        padding: isCollapsed ? '8px 14px 8px 18px' : '9px 14px 6px 18px',
                        borderBottom: isCollapsed ? rowBorder : 'none',
                        boxShadow: isCollapsed ? `inset 3px 0 0 ${accent.color}` : 'none',
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '10px', color: mutedColor, width: '10px' }}>
                          {isCollapsed ? '▶' : '▼'}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '2px 9px',
                            borderRadius: '999px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            color: accent.color,
                            background: accent.bg,
                            border: `1px solid ${accent.border}`,
                          }}
                        >
                          <span
                            style={{
                              width: '5px',
                              height: '5px',
                              borderRadius: '50%',
                              background: accent.color,
                              display: 'inline-block',
                            }}
                          />
                          {group.stage}
                        </span>
                        {isCollapsed && (
                          <span style={{ fontSize: '11.5px', color: mutedColor, fontWeight: 500 }}>
                            ({primaryRow.label})
                          </span>
                        )}
                      </div>
                    </td>

                    {isCollapsed ? (
                      <>
                        {primaryVals.map((v, i) => (
                          <td
                            key={displayedMonths[i]}
                            style={{
                              textAlign: 'right',
                              fontVariantNumeric: 'tabular-nums',
                              background: 'rgba(255,255,255,0.015)',
                              color: v === 0 ? mutedColor : '#cbd5e1',
                              opacity: v === 0 ? 0.35 : 0.95,
                              fontWeight: 600,
                            }}
                          >
                            {v === 0 ? '—' : fmt(v)}
                          </td>
                        ))}
                        <td style={{ textAlign: 'right', background: 'rgba(255,255,255,0.015)' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              minWidth: '46px',
                              textAlign: 'right',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontVariantNumeric: 'tabular-nums',
                              fontWeight: 700,
                              fontSize: '12px',
                              background: primaryYtd > 0 ? accent.bg : 'transparent',
                              color: primaryYtd > 0 ? accent.color : mutedColor,
                            }}
                          >
                            {primaryYtd === 0 ? '—' : fmt(primaryYtd)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', paddingRight: '16px', background: 'rgba(255,255,255,0.015)' }}>
                          <MiniSparkline values={primaryVals} color={accent.color} />
                        </td>
                      </>
                    ) : (
                      <td
                        colSpan={displayedMonths.length + 2}
                        style={{ background: stickyBg, borderBottom: 'none', padding: 0 }}
                      />
                    )}
                  </tr>

                  {!isCollapsed &&
                    group.rows.map((row, rIdx) => {
                      const rowVals = displayedMonths.map((ym) => getCellVal(ym, row.key));
                      const rowMax = Math.max(...rowVals, 0);
                      const ytdVal = rowVals.reduce((a, b) => a + b, 0);
                      const isPrimaryRow = rIdx === 0 && group.rows.length > 1;

                      return (
                        <tr key={row.key} className="sleek-metric-row">
                          <td
                            style={{
                              position: 'sticky',
                              left: 0,
                              zIndex: 1,
                              background: stickyBg,
                              paddingLeft: '28px',
                              fontWeight: isPrimaryRow ? 600 : 500,
                              color: isPrimaryRow ? textColor : '#cbd5e1',
                              boxShadow: `inset 3px 0 0 ${accent.color}`,
                            }}
                          >
                            {row.label}
                          </td>
                          {rowVals.map((v, idx) => {
                            const intensity = heatmapOn && rowMax > 0 && v > 0 ? 0.06 + (v / rowMax) * 0.24 : 0;
                            return (
                              <td
                                key={displayedMonths[idx]}
                                style={{
                                  textAlign: 'right',
                                  fontVariantNumeric: 'tabular-nums',
                                  color: v === 0 ? mutedColor : textColor,
                                  opacity: v === 0 ? 0.35 : 1,
                                  fontWeight: v > 0 ? (isPrimaryRow ? 600 : 500) : 400,
                                  background: intensity > 0 ? `rgba(${accent.rgb}, ${intensity.toFixed(2)})` : 'transparent',
                                }}
                              >
                                {v === 0 ? '—' : fmt(v)}
                              </td>
                            );
                          })}
                          <td style={{ textAlign: 'right' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                minWidth: '46px',
                                textAlign: 'right',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontVariantNumeric: 'tabular-nums',
                                fontWeight: 700,
                                fontSize: '12px',
                                background: ytdVal > 0 ? accent.bg : 'transparent',
                                color: ytdVal > 0 ? accent.color : mutedColor,
                                opacity: ytdVal === 0 ? 0.4 : 1,
                              }}
                            >
                              {ytdVal === 0 ? '—' : fmt(ytdVal)}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center', paddingRight: '16px' }}>
                            <MiniSparkline values={rowVals} color={accent.color} />
                          </td>
                        </tr>
                      );
                    })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderMonthlyBifurcationTable = () => (
    <div
      data-motion="reveal"
      style={{
        borderRadius: '12px',
        background: subCardBg,
        border: `1px solid ${borderColor}`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '13px 18px',
          borderBottom: `1px solid ${borderColor}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          background: 'rgba(255,255,255,0.02)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-0.01em' }}>
            Joining Bifurcation
          </h3>
          <span style={{ fontSize: '12px', color: mutedColor, fontWeight: 500 }}>
            · Channel, Internal Source, Employment Type &amp; Role Category
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '4px 11px',
              borderRadius: '999px',
              fontSize: '11.5px',
              fontWeight: 700,
              color: '#eab308',
              background: 'rgba(234, 179, 8, 0.12)',
              border: '1px solid rgba(234, 179, 8, 0.42)',
            }}
          >
            Ref. &amp; External Share: {refExtBannerPct}
          </span>
          <button
            type="button"
            onClick={toggleAllBifGroups}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: `1px solid ${borderColor}`,
              background: 'rgba(255,255,255,0.04)',
              color: '#cbd5e1',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {anyBifCollapsed ? 'Expand All Groups' : 'Collapse Lower Groups'}
          </button>
        </div>
      </div>

      <div className="table-scroll" style={{ width: '100%', maxWidth: '100%', overflowX: 'auto' }}>
        <table className="sleek-funnel-table" style={{ minWidth: `${340 + displayedMonths.length * 72}px` }}>
          <thead>
            <tr>
              <th
                style={{
                  textAlign: 'left',
                  paddingLeft: '18px',
                  position: 'sticky',
                  left: 0,
                  zIndex: 3,
                  background: '#162033',
                  minWidth: '220px',
                }}
              >
                Metric / Channel
              </th>
              {displayedMonths.map((ym) => (
                <th key={ym} style={{ textAlign: 'right' }}>
                  {formatYearMonth(ym)}
                </th>
              ))}
              <th style={{ textAlign: 'right', minWidth: '88px', color: '#38bdf8' }}>{ytdColumnLabel}</th>
              <th style={{ textAlign: 'right', paddingRight: '18px', minWidth: '82px' }}>Share %</th>
            </tr>
          </thead>
          <tbody>
            {BIFURCATION_GROUPS.map((group) => {
              const accent = STAGE_ACCENTS[group.stage] || STAGE_ACCENTS['Channel'];
              const isCollapsed = Boolean(collapsedBif[group.stage]);
              const groupYtdTotal = group.rows.reduce((sum, r) => sum + getRowSum(r.key), 0);

              return (
                <Fragment key={group.stage}>
                  <tr
                    className="stage-band-row"
                    onClick={() =>
                      setCollapsedBif((prev) => ({
                        ...prev,
                        [group.stage]: !prev[group.stage],
                      }))
                    }
                    style={{ cursor: 'pointer' }}
                    title={isCollapsed ? `Expand ${group.stage}` : `Collapse ${group.stage}`}
                  >
                    <td
                      style={{
                        position: 'sticky',
                        left: 0,
                        zIndex: 2,
                        background: isCollapsed ? '#111b2e' : stickyBg,
                        padding: isCollapsed ? '8px 14px 8px 18px' : '9px 14px 6px 18px',
                        borderBottom: isCollapsed ? rowBorder : 'none',
                        boxShadow: isCollapsed ? `inset 3px 0 0 ${accent.color}` : 'none',
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '10px', color: mutedColor, width: '10px' }}>
                          {isCollapsed ? '▶' : '▼'}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '2px 9px',
                            borderRadius: '999px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            color: accent.color,
                            background: accent.bg,
                            border: `1px solid ${accent.border}`,
                          }}
                        >
                          <span
                            style={{
                              width: '5px',
                              height: '5px',
                              borderRadius: '50%',
                              background: accent.color,
                              display: 'inline-block',
                            }}
                          />
                          {group.stage === 'Source' ? 'Internal Source' : group.stage}
                        </span>
                      </div>
                    </td>

                    {isCollapsed ? (
                      <td
                        colSpan={displayedMonths.length + 2}
                        style={{
                          background: 'rgba(255,255,255,0.015)',
                          padding: '8px 18px 8px 8px',
                          borderBottom: rowBorder,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                            {group.rows.map((r) => {
                              const rSum = getRowSum(r.key);
                              const share = groupYtdTotal > 0 ? Math.round((rSum / groupYtdTotal) * 100) : 0;
                              return (
                                <span
                                  key={r.key}
                                  style={{
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    fontSize: '11.5px',
                                    background: 'rgba(255,255,255,0.045)',
                                    border: `1px solid ${borderColor}`,
                                    color: '#cbd5e1',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {group.stage === 'Category' ? `Cat ${r.label}` : r.label}:{' '}
                                  <strong style={{ color: '#f8fafc' }}>{fmt(rSum)}</strong>{' '}
                                  <span style={{ color: mutedColor }}>({share}%)</span>
                                </span>
                              );
                            })}
                          </div>
                          <span style={{ fontSize: '11.5px', color: accent.color, fontWeight: 700 }}>
                            Total: {fmt(groupYtdTotal)}
                          </span>
                        </div>
                      </td>
                    ) : (
                      <td
                        colSpan={displayedMonths.length + 2}
                        style={{ background: stickyBg, borderBottom: 'none', padding: 0 }}
                      />
                    )}
                  </tr>

                  {!isCollapsed &&
                    group.rows.map((row) => {
                      const rowVals = displayedMonths.map((ym) => getCellVal(ym, row.key));
                      const ytdVal = rowVals.reduce((a, b) => a + b, 0);
                      const shareStr = groupYtdTotal > 0 ? `${((ytdVal / groupYtdTotal) * 100).toFixed(1)}%` : '—';

                      return (
                        <tr key={row.key} className="sleek-metric-row">
                          <td
                            style={{
                              position: 'sticky',
                              left: 0,
                              zIndex: 1,
                              background: stickyBg,
                              paddingLeft: '28px',
                              fontWeight: 500,
                              color: '#cbd5e1',
                              boxShadow: `inset 3px 0 0 ${accent.color}`,
                            }}
                          >
                            {group.stage === 'Category' ? `Category ${row.label}` : row.label}
                          </td>
                          {rowVals.map((v, idx) => (
                            <td
                              key={displayedMonths[idx]}
                              style={{
                                textAlign: 'right',
                                fontVariantNumeric: 'tabular-nums',
                                color: v === 0 ? mutedColor : textColor,
                                opacity: v === 0 ? 0.35 : 1,
                                fontWeight: v > 0 ? 500 : 400,
                              }}
                            >
                              {v === 0 ? '—' : fmt(v)}
                            </td>
                          ))}
                          <td style={{ textAlign: 'right' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                minWidth: '46px',
                                textAlign: 'right',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontVariantNumeric: 'tabular-nums',
                                fontWeight: 700,
                                fontSize: '12px',
                                background: ytdVal > 0 ? accent.bg : 'transparent',
                                color: ytdVal > 0 ? accent.color : mutedColor,
                                opacity: ytdVal === 0 ? 0.4 : 1,
                              }}
                            >
                              {ytdVal === 0 ? '—' : fmt(ytdVal)}
                            </span>
                          </td>
                          <td
                            style={{
                              textAlign: 'right',
                              paddingRight: '18px',
                              fontVariantNumeric: 'tabular-nums',
                              fontSize: '12px',
                              fontWeight: 600,
                              color: ytdVal > 0 ? '#cbd5e1' : mutedColor,
                              opacity: ytdVal === 0 ? 0.4 : 1,
                            }}
                          >
                            {shareStr}
                          </td>
                        </tr>
                      );
                    })}

                  {!isCollapsed && group.showNonInternalPctRow && (
                    <tr className="sleek-pct-row">
                      <td
                        style={{
                          position: 'sticky',
                          left: 0,
                          zIndex: 1,
                          background: '#1c1b18',
                          paddingLeft: '28px',
                          fontWeight: 700,
                          fontSize: '12px',
                          color: '#eab308',
                          boxShadow: 'inset 3px 0 0 #eab308',
                        }}
                      >
                        Ref. &amp; External Share %
                      </td>
                      {displayedMonths.map((ym) => {
                        const empRef = getCellVal(ym, 'chEmpReferral');
                        const busRef = getCellVal(ym, 'chBusReference');
                        const ext = getCellVal(ym, 'chExternal');
                        const totJoin =
                          getCellVal(ym, 'chInternal') +
                          getCellVal(ym, 'chCampus') +
                          empRef +
                          busRef +
                          ext;
                        const pctVal = totJoin > 0 ? `${(((empRef + busRef + ext) / totJoin) * 100).toFixed(1)}%` : '—';
                        return (
                          <td
                            key={ym}
                            style={{
                              textAlign: 'right',
                              fontVariantNumeric: 'tabular-nums',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: totJoin > 0 ? '#eab308' : mutedColor,
                              opacity: totJoin > 0 ? 1 : 0.35,
                              background: 'rgba(234, 179, 8, 0.08)',
                            }}
                          >
                            {pctVal}
                          </td>
                        );
                      })}
                      <td
                        style={{
                          textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums',
                          fontSize: '12px',
                          fontWeight: 800,
                          color: '#eab308',
                          background: 'rgba(234, 179, 8, 0.12)',
                        }}
                      >
                        {computeChannelRefExtPct(displayedMonths)}
                      </td>
                      <td
                        style={{
                          textAlign: 'right',
                          paddingRight: '18px',
                          fontVariantNumeric: 'tabular-nums',
                          fontSize: '12px',
                          fontWeight: 800,
                          color: '#eab308',
                          background: 'rgba(234, 179, 8, 0.12)',
                        }}
                      >
                        {computeChannelRefExtPct(displayedMonths)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <section
      id="recruitment-funnel-section"
      className="panel"
      style={{
        marginTop: '28px',
        padding: '22px',
        borderRadius: '14px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        fontFamily: 'var(--font-body), Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <style jsx>{`
        .sleek-funnel-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          letter-spacing: -0.01em;
        }
        .sleek-funnel-table thead th {
          background: ${headerBg};
          color: #94a3b8;
          font-weight: 700;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 10px 12px;
          border-bottom: 1px solid ${borderColor};
          white-space: nowrap;
        }
        .sleek-funnel-table tbody td {
          padding: 7.5px 12px;
          border-bottom: ${rowBorder};
          white-space: nowrap;
          transition: background 0.12s ease;
        }
        .sleek-metric-row:hover td {
          background: rgba(56, 189, 248, 0.07) !important;
        }
        .funnel-visual-top {
          display: grid;
          grid-template-columns: minmax(0, 1.85fr) minmax(290px, 1fr);
          gap: 18px;
          margin-bottom: 22px;
        }
        .bifurcation-card-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
        @media (max-width: 1180px) {
          .bifurcation-card-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 1024px) {
          .funnel-visual-top {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        @media (max-width: 640px) {
          .bifurcation-card-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>

      {/* Header & Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <p className="kicker" style={{ marginBottom: '3px' }}>End-to-End Conversion &amp; Joining Split</p>
          <h2 style={{ margin: 0, fontSize: '21px', letterSpacing: '-0.02em' }}>
            Stage-Wise Recruitment Funnel &amp; Joining Bifurcation
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '12.5px' }}>
            {selectedBu === 'all' ? 'All Business Units' : selectedBu} ·{' '}
            {selectedRecruiter === 'all' ? 'All Recruiters' : `Recruiter: ${selectedRecruiter}`} · {periodTagLabel}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          {/* Visual View | Monthly Table Switcher */}
          <div
            role="tablist"
            aria-label="Funnel display view"
            style={{
              display: 'inline-flex',
              padding: '3px',
              borderRadius: '9px',
              background: 'rgba(255,255,255,0.06)',
              border: `1px solid ${borderColor}`,
            }}
          >
            {[
              { id: 'visual', label: 'Visual View' },
              { id: 'table', label: 'Monthly Table' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={viewMode === t.id}
                onClick={() => setViewMode(t.id)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: viewMode === t.id ? '#059669' : 'transparent',
                  color: viewMode === t.id ? '#ffffff' : '#cbd5e1',
                  transition: 'all 0.15s ease',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={selectedRecruiter}
            onChange={(e) => setSelectedRecruiter(e.target.value)}
            aria-label="Filter Funnel by Recruiter"
            style={{
              height: '38px',
              padding: '0 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              color: 'inherit',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            <option value="all" style={{ background: '#0f172a', color: '#fff' }}>
              Recruiter: All Recruiters
            </option>
            {recruitersList.map((rName) => (
              <option key={rName} value={rName} style={{ background: '#0f172a', color: '#fff' }}>
                Recruiter: {rName}
              </option>
            ))}
          </select>

          <select
            value={periodMode}
            onChange={(e) => setPeriodMode(e.target.value)}
            aria-label="Select Funnel Timeline"
            style={{
              height: '38px',
              padding: '0 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              color: 'inherit',
              border: '1px solid rgba(234, 179, 8, 0.55)',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            <option value="fy26_27" style={{ background: '#0f172a', color: '#fff' }}>
              FY 2026–27 (Apr ’26 – Mar ’27)
            </option>
            <option value="fy25_26" style={{ background: '#0f172a', color: '#fff' }}>
              FY 2025–26 (Jun ’25 – Mar ’26)
            </option>
            <option value="all_from_jun25" style={{ background: '#0f172a', color: '#fff' }}>
              All Months (Jun ’25 – Mar ’27)
            </option>
          </select>

          {viewMode === 'visual' && activeMonths.length > 0 && (
            <select
              value={visualMonth}
              onChange={(e) => setVisualMonth(e.target.value)}
              aria-label="Select Month for Visual View"
              style={{
                height: '38px',
                padding: '0 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.06)',
                color: 'inherit',
                border: `1px solid ${borderColor}`,
                fontWeight: 600,
                fontSize: '12.5px',
                cursor: 'pointer',
              }}
            >
              <option value="all" style={{ background: '#0f172a', color: '#fff' }}>
                Period: Full YTD
              </option>
              {[...activeMonths].reverse().map((ym) => (
                <option key={ym} value={ym} style={{ background: '#0f172a', color: '#fff' }}>
                  Month: {formatYearMonth(ym)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {viewMode === 'visual' ? (
        <>
          {/* Top Visual Grid: Horizontal Funnel + Conversion Summary */}
          <div className="funnel-visual-top">
            {/* Left Card: Horizontal Stage Funnel */}
            <div
              style={{
                borderRadius: '12px',
                background: subCardBg,
                border: `1px solid ${borderColor}`,
                padding: '18px 20px',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '16px',
                  paddingBottom: '12px',
                  borderBottom: `1px solid ${borderColor}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
                    Stage-Wise Recruitment Funnel
                  </h3>
                  <span style={{ fontSize: '12px', color: mutedColor }}>
                    · TA Round, Interviews (R1–R3), Offers &amp; Joinings
                  </span>
                </div>
                <span style={{ fontSize: '11px', color: mutedColor }}>
                  Step % = conversion from previous stage · Offer % = Offer ÷ R1 Shortlist · &gt;100% highlighted when stage exceeds baseline
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {funnelVisualStages.map((stage) => (
                  <div
                    key={stage.key}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '124px minmax(0, 1fr) 136px',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <span
                      style={{
                        textAlign: 'right',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#cbd5e1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {stage.label}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          flex: stage.inlineStats || stage.inlineBadge ? '0 1 auto' : '1 1 auto',
                          width: stage.inlineStats || stage.inlineBadge ? `${Math.max(stage.widthPct, 4)}%` : '100%',
                          maxWidth: stage.inlineStats || stage.inlineBadge ? '52%' : '100%',
                          minWidth: stage.value > 0 ? '10px' : '0px',
                          height: '22px',
                          borderRadius: '6px',
                          background: stage.inlineStats || stage.inlineBadge ? stage.gradient : 'rgba(255,255,255,0.04)',
                          overflow: 'hidden',
                          position: 'relative',
                          transition: 'width 840ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      >
                        {!(stage.inlineStats || stage.inlineBadge) && (
                          <div
                            style={{
                              width: `${stage.widthPct}%`,
                              height: '100%',
                              borderRadius: '6px',
                              background: stage.gradient,
                              transition: 'width 840ms cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                          />
                        )}
                      </div>

                      {stage.inlineStats && (
                        <div
                          style={{
                            display: 'inline-flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            background: 'rgba(255, 255, 255, 0.035)',
                            border: `1px solid ${borderColor}`,
                            fontSize: '11px',
                            color: mutedColor,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {stage.inlineStats.map((st, sIdx) => (
                            <span key={st.label}>
                              {sIdx > 0 && <span style={{ marginRight: '8px', opacity: 0.4 }}>·</span>}
                              {st.label}{' '}
                              <strong style={{ color: '#e2e8f0', fontVariantNumeric: 'tabular-nums' }}>
                                {fmt(st.val)}
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}

                      {stage.inlineBadge && (
                        <span
                          style={{
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: stage.inlineBadge.color,
                            background: stage.inlineBadge.bg,
                            border: `1px solid ${stage.inlineBadge.border}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {stage.inlineBadge.text}
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '8px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <strong
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                          color: '#f8fafc',
                        }}
                      >
                        {fmt(stage.value)}
                      </strong>
                      {stage.convPct ? (
                        <span
                          title={stage.convTitle}
                          style={{
                            minWidth: '50px',
                            textAlign: 'center',
                            padding: '2px 7px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            fontVariantNumeric: 'tabular-nums',
                            color: stage.isOver100 ? '#facc15' : stage.color,
                            background: stage.isOver100 ? 'rgba(234, 179, 8, 0.16)' : stage.badgeBg,
                            border: stage.isOver100 ? '1px solid rgba(250, 204, 21, 0.45)' : '1px solid transparent',
                          }}
                        >
                          {stage.convPct}
                        </span>
                      ) : (
                        <span style={{ minWidth: '50px' }} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card: Conversion Summary */}
            <div
              style={{
                borderRadius: '12px',
                background: subCardBg,
                border: `1px solid ${borderColor}`,
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  marginBottom: '14px',
                  paddingBottom: '12px',
                  borderBottom: `1px solid ${borderColor}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>Conversion Summary</h3>
                <span style={{ fontSize: '11px', color: mutedColor }}>{periodTagLabel}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', flex: 1, justifyContent: 'space-between' }}>
                {conversionCards.map((c) => (
                  <div
                    key={c.key}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: c.bg,
                      border: `1px solid ${c.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9' }}>{c.label}</div>
                      <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '3px' }}>{c.sub}</div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '13.5px',
                          fontWeight: 800,
                          fontVariantNumeric: 'tabular-nums',
                          color: '#0f172a',
                          background: c.color,
                        }}
                      >
                        {c.value}
                      </span>
                      <MiniSparkline values={c.trend} color={c.color} width={64} height={16} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Visual Row: Joining Bifurcation 4-Card Grid */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Joining Bifurcation</h3>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#eab308',
                  background: 'rgba(234, 179, 8, 0.12)',
                  border: '1px solid rgba(234, 179, 8, 0.45)',
                }}
              >
                Ref. &amp; External Share: {refExtBannerPct}
              </span>
            </div>

            <div className="bifurcation-card-grid">
              {/* Card 1: By Channel (Donut) */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: subCardBg,
                  border: `1px solid ${borderColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#f1f5f9' }}>By Channel</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
                  <BifurcationDonut
                    segments={bifVisualData.channelItems}
                    total={bifVisualData.channelTotal}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, minWidth: 0 }}>
                    {bifVisualData.channelItems.map((item) => (
                      <div
                        key={item.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                          fontSize: '11.5px',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                          <span
                            style={{
                              width: '7px',
                              height: '7px',
                              borderRadius: '50%',
                              background: item.color,
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              color: '#cbd5e1',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.label}
                          </span>
                        </span>
                        <strong style={{ color: '#f8fafc', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                          {fmt(item.value)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card 2: Internal Source */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: subCardBg,
                  border: `1px solid ${borderColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#f1f5f9' }}>Internal Source</h4>
                  <span style={{ fontSize: '11.5px', color: mutedColor, fontWeight: 600 }}>
                    {fmt(bifVisualData.sourceTotal)} total
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: 'center' }}>
                  {bifVisualData.sourceItems.map((item) => {
                    const share = bifVisualData.sourceTotal > 0 ? (item.value / bifVisualData.sourceTotal) * 100 : 0;
                    return (
                      <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: '#cbd5e1', fontWeight: 500 }}>{item.label}</span>
                          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                            <strong style={{ color: '#f8fafc' }}>{fmt(item.value)}</strong>{' '}
                            <span style={{ color: mutedColor, fontSize: '11px' }}>{Math.round(share)}%</span>
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '6px', borderRadius: '999px', background: 'rgba(148, 163, 184, 0.16)', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, share)}%`, height: '100%', borderRadius: '999px', background: item.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 3: Employment Type */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: subCardBg,
                  border: `1px solid ${borderColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#f1f5f9' }}>Employment Type</h4>
                  <span style={{ fontSize: '11.5px', color: mutedColor, fontWeight: 600 }}>
                    {fmt(bifVisualData.empTotal)} total
                  </span>
                </div>

                {/* Segmented Horizontal Bar */}
                <div
                  style={{
                    display: 'flex',
                    width: '100%',
                    height: '20px',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    background: 'rgba(148, 163, 184, 0.14)',
                    gap: '2px',
                  }}
                >
                  {bifVisualData.empTotal > 0 &&
                    bifVisualData.empItems
                      .filter((x) => x.value > 0)
                      .map((item) => (
                        <div
                          key={item.key}
                          title={`${item.label}: ${fmt(item.value)}`}
                          style={{
                            width: `${(item.value / bifVisualData.empTotal) * 100}%`,
                            height: '100%',
                            background: item.color,
                            transition: 'width 840ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />
                      ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, justifyContent: 'center' }}>
                  {bifVisualData.empItems.map((item) => {
                    const share = bifVisualData.empTotal > 0 ? ((item.value / bifVisualData.empTotal) * 100).toFixed(1) : '0.0';
                    return (
                      <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#cbd5e1' }}>
                          <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: item.color }} />
                          {item.label}
                        </span>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                          <strong style={{ color: '#f8fafc' }}>{fmt(item.value)}</strong>{' '}
                          <span style={{ color: mutedColor, fontSize: '11px' }}>· {share}%</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card 4: Role Category */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: subCardBg,
                  border: `1px solid ${borderColor}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#f1f5f9' }}>Role Category</h4>
                  <span style={{ fontSize: '11.5px', color: mutedColor, fontWeight: 600 }}>
                    {fmt(bifVisualData.catTotal)} total
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, justifyContent: 'center' }}>
                  {bifVisualData.catItems.map((item) => {
                    const share = bifVisualData.catTotal > 0 ? (item.value / bifVisualData.catTotal) * 100 : 0;
                    return (
                      <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                          <span style={{ color: '#cbd5e1', fontWeight: 500 }}>{item.label}</span>
                          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                            <strong style={{ color: '#f8fafc' }}>{fmt(item.value)}</strong>{' '}
                            <span style={{ color: mutedColor, fontSize: '11px' }}>({Math.round(share)}%)</span>
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '6px', borderRadius: '999px', background: 'rgba(148, 163, 184, 0.16)', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, share)}%`, height: '100%', borderRadius: '999px', background: item.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {renderMonthlyFunnelTable()}
          {renderMonthlyBifurcationTable()}
        </>
      )}
    </section>
  );
}

/* ---------- Cost Analysis: MoM Team ROI & Cost Per Hire (CPH) Section ---------- */

const CHANNEL_CTC_LIST = [
  { key: 'Internal', label: 'Channel CTC: Internal (Monthly)', accent: '#38bdf8' },
  { key: 'Campus', label: 'Channel CTC: Campus (Monthly)', accent: '#60a5fa' },
  { key: 'Careers Page', label: 'Channel CTC: Careers Page (Monthly)', accent: '#818cf8' },
  { key: 'Employee Referrals', label: 'Channel CTC: Employee Referrals (Monthly)', accent: '#eab308' },
  { key: 'Business Reference', label: 'Channel CTC: Business Reference (Monthly)', accent: '#f59e0b' },
  { key: 'External', label: 'Channel CTC: External (Monthly)', accent: '#f87171' },
];

function CostAndRoiAnalyticsSection({
  costAnalytics,
  costAnalyticsOverall,
  unitKey,
  selectedBu,
}) {
  const [periodMode, setPeriodMode] = useState('fy26_27'); // 'fy26_27' | 'fy25_26' | 'all_from_jun25'
  const [cphMode, setCphMode] = useState('blended'); // 'blended' | 'direct' | 'team'
  const [showToolsModal, setShowToolsModal] = useState(false);
  const [showChannelCtc, setShowChannelCtc] = useState(false);

  const activeCostStore = useMemo(() => {
    if (unitKey === 'overall' && selectedBu === 'all') {
      return costAnalyticsOverall || costAnalytics || {};
    }
    return costAnalytics || costAnalyticsOverall || {};
  }, [unitKey, selectedBu, costAnalytics, costAnalyticsOverall]);

  const activeMonthlyMap = useMemo(() => {
    if (!activeCostStore) return {};
    if (selectedBu === 'all') {
      return activeCostStore.byMonth || {};
    }
    return (activeCostStore.byBu && activeCostStore.byBu[selectedBu]) || {};
  }, [activeCostStore, selectedBu]);

  const displayedMonths = useMemo(() => {
    if (periodMode === 'fy26_27') {
      return generateMonthSequence('2026-04', '2027-03');
    }
    if (periodMode === 'fy25_26') {
      return generateMonthSequence('2025-06', '2026-03');
    }
    return generateMonthSequence('2025-06', '2027-03');
  }, [periodMode]);

  const ytdLabel = useMemo(() => {
    if (periodMode === 'fy26_27') return 'FY 26–27 YTD';
    if (periodMode === 'fy25_26') return 'FY 25–26 Total';
    return 'Overall Total';
  }, [periodMode]);

  const monthSeries = useMemo(() => {
    return displayedMonths.map((ym) => {
      const m = activeMonthlyMap[ym] || {};
      const joined = Number(m.joined || 0);
      const joinedFulltime = Number(m.joinedFulltime || 0);
      const joinedIntern = Number(m.joinedIntern || 0);
      const internalJoined = Number(m.internalJoined || 0);
      const empReferralJoined = Number(m.empReferralJoined || 0);
      const busReferenceJoined = Number(m.busReferenceJoined || 0);
      const externalJoined = Number(m.externalJoined || 0);

      const rawStrength = Number(m.teamStrength || 0);
      const fallbackStrength = Number(
        activeCostStore?.teamStrengthByMonth?.[ym] ??
          costAnalyticsOverall?.teamStrengthByMonth?.[ym] ??
          0
      );
      const teamStrength = rawStrength > 0 ? rawStrength : fallbackStrength;

      const teamPayrollCost = joined > 0 ? Number(m.teamPayrollCost || 0) : 0;
      const toolsCost = joined > 0 ? Number(m.toolsCost || 0) : 0;
      const empReferralCost = Number(m.empReferralCost || 0);
      const externalAgencyCost = Number(m.externalAgencyCost || 0);
      const variableCost = Number(m.variableCost || empReferralCost + externalAgencyCost);

      const totalBlendedCost = teamPayrollCost + toolsCost + variableCost;
      const directCostExclPayroll = toolsCost + variableCost;
      const activeTotalCost =
        cphMode === 'blended'
          ? totalBlendedCost
          : cphMode === 'direct'
          ? directCostExclPayroll
          : teamPayrollCost;
      const activeCph = joined > 0 ? Math.round(activeTotalCost / joined) : 0;

      const weightedMonthlyRoiVal = Number(m.weightedMonthlyRoiVal || 0);
      const teamRoi =
        teamPayrollCost > 0
          ? Math.round((weightedMonthlyRoiVal / teamPayrollCost) * 10) / 10
          : 0;

      const agencyCostSaved = Number(m.agencyCostSaved || 0);
      const totalAnnualCtcHired = Number(m.totalAnnualCtcHired || 0);

      const rawChCtc = m.channelMonthlyCtc || {};
      const channelMonthlyCtc = {};
      CHANNEL_CTC_LIST.forEach((ch) => {
        channelMonthlyCtc[ch.key] = joined > 0 ? Number(rawChCtc[ch.key] || 0) : 0;
      });

      return {
        month: ym,
        label: formatYearMonth(ym),
        joined,
        joinedFulltime,
        joinedIntern,
        internalJoined,
        empReferralJoined,
        busReferenceJoined,
        externalJoined,
        teamStrength,
        teamPayrollCost,
        toolsCost,
        empReferralCost,
        externalAgencyCost,
        variableCost,
        totalBlendedCost,
        directCostExclPayroll,
        activeTotalCost,
        activeCph,
        weightedMonthlyRoiVal,
        teamRoi,
        agencyCostSaved,
        totalAnnualCtcHired,
        channelMonthlyCtc,
      };
    });
  }, [displayedMonths, activeMonthlyMap, activeCostStore, costAnalyticsOverall, cphMode]);

  const summary = useMemo(() => {
    let totalJoined = 0;
    let totalFulltime = 0;
    let totalIntern = 0;
    let internalJoined = 0;
    let empReferralJoined = 0;
    let busReferenceJoined = 0;
    let externalJoined = 0;
    let latestTeamStrength = 0;

    let sumPayroll = 0;
    let sumTools = 0;
    let sumEmpRefCost = 0;
    let sumExtAgencyCost = 0;
    let sumActiveCost = 0;
    let sumWeightedRoiVal = 0;
    let sumAgencySaved = 0;
    let sumAnnualCtc = 0;

    let activeRoiMonths = 0;
    let sumMonthlyRois = 0;

    const channelMonthlyCtcTotals = {};
    CHANNEL_CTC_LIST.forEach((ch) => {
      channelMonthlyCtcTotals[ch.key] = 0;
    });

    monthSeries.forEach((m) => {
      if (m.teamStrength > 0) {
        latestTeamStrength = m.teamStrength;
      }

      if (m.joined > 0) {
        totalJoined += m.joined;
        totalFulltime += m.joinedFulltime;
        totalIntern += m.joinedIntern;
        internalJoined += m.internalJoined;
        empReferralJoined += m.empReferralJoined;
        busReferenceJoined += m.busReferenceJoined;
        externalJoined += m.externalJoined;

        sumPayroll += m.teamPayrollCost;
        sumTools += m.toolsCost;
        sumEmpRefCost += m.empReferralCost;
        sumExtAgencyCost += m.externalAgencyCost;
        sumActiveCost += m.activeTotalCost;
        sumWeightedRoiVal += m.weightedMonthlyRoiVal;
        sumAgencySaved += m.agencyCostSaved;
        sumAnnualCtc += m.totalAnnualCtcHired;

        CHANNEL_CTC_LIST.forEach((ch) => {
          channelMonthlyCtcTotals[ch.key] += Number(m.channelMonthlyCtc?.[ch.key] || 0);
        });

        if (m.teamRoi > 0) {
          activeRoiMonths++;
          sumMonthlyRois += m.teamRoi;
        }
      }
    });

    const avgTeamRoi =
      sumPayroll > 0
        ? Math.round((sumWeightedRoiVal / sumPayroll) * 10) / 10
        : activeRoiMonths > 0
        ? Math.round((sumMonthlyRois / activeRoiMonths) * 10) / 10
        : 0;

    const ytdCph = totalJoined > 0 ? Math.round(sumActiveCost / totalJoined) : 0;

    const internalSourcedPool = internalJoined + busReferenceJoined;
    const internalFixedPoolCost =
      cphMode === 'blended'
        ? sumPayroll + sumTools
        : cphMode === 'direct'
        ? sumTools
        : sumPayroll;
    const internalCph =
      internalSourcedPool > 0 ? Math.round(internalFixedPoolCost / internalSourcedPool) : 0;
    const referralCph =
      cphMode === 'team'
        ? 0
        : empReferralJoined > 0
        ? Math.round(sumEmpRefCost / empReferralJoined)
        : 0;
    const externalCph =
      cphMode === 'team'
        ? 0
        : externalJoined > 0
        ? Math.round(sumExtAgencyCost / externalJoined)
        : 0;

    return {
      totalJoined,
      totalFulltime,
      totalIntern,
      internalJoined,
      empReferralJoined,
      busReferenceJoined,
      externalJoined,
      latestTeamStrength,
      sumPayroll,
      sumTools,
      sumEmpRefCost,
      sumExtAgencyCost,
      sumActiveCost,
      sumWeightedRoiVal,
      sumAgencySaved,
      sumAnnualCtc,
      avgTeamRoi,
      ytdCph,
      internalCph,
      referralCph,
      externalCph,
      channelMonthlyCtcTotals,
    };
  }, [monthSeries, cphMode]);

  const toolsList = activeCostStore?.tools || costAnalyticsOverall?.tools || [];
  const roiTarget = Number(activeCostStore?.roiTarget || 15);

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const subCardBg = 'rgba(15, 23, 42, 0.16)';
  const borderColor = 'rgba(255, 255, 255, 0.1)';
  const rowBorder = '1px solid rgba(255, 255, 255, 0.055)';
  const textColor = '#f1f5f9';
  const mutedColor = '#94a3b8';
  const stickyBg = '#0d1526';
  const headerBg = 'rgba(30, 41, 59, 0.75)';

  const activeChartMonths = monthSeries.filter((m) => m.joined > 0 || m.activeTotalCost > 0);
  const chartData = activeChartMonths.length > 0 ? activeChartMonths : monthSeries.slice(0, 8);
  const maxRoi = Math.max(roiTarget * 1.35, ...chartData.map((d) => d.teamRoi || 0), 20);
  const maxCph = Math.max(...chartData.map((d) => d.activeCph || 0), 50000);

  const cphModeTitle =
    cphMode === 'blended'
      ? 'Blended CPH'
      : cphMode === 'direct'
      ? 'Direct CPH'
      : 'Team CPH';

  const activeCostLabel =
    cphMode === 'blended'
      ? 'Total Blended TA Cost'
      : cphMode === 'direct'
      ? 'Total Direct Hiring Cost'
      : 'Total Team Payroll Cost';

  const activeCphRowLabel =
    cphMode === 'blended'
      ? 'Cost Per Hire (Blended ₹)'
      : cphMode === 'direct'
      ? 'Cost Per Hire (Direct ₹)'
      : 'Cost Per Hire (Team Only ₹)';

  const postJoinRows = [
    {
      key: 'teamStrength',
      label: 'Team Strength',
      accent: '#38bdf8',
      format: (v) => (v === 0 ? '—' : fmt(v)),
      ytdVal: summary.latestTeamStrength,
    },
    {
      key: 'teamPayrollCost',
      label: 'TA Team Payroll (Allocated)',
      accent: '#64748b',
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.sumPayroll,
    },
    {
      key: 'toolsCost',
      label: 'TA Tools Subscription (Monthly)',
      accent: '#a78bfa',
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.sumTools,
    },
    {
      key: 'empReferralCost',
      label: 'Employee Referral Payouts (Col R)',
      accent: '#eab308',
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.sumEmpRefCost,
    },
    {
      key: 'externalAgencyCost',
      label: 'External Agency Fees (8.33% Col R)',
      accent: '#f87171',
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.sumExtAgencyCost,
    },
    {
      key: 'activeTotalCost',
      label: activeCostLabel,
      accent: '#38bdf8',
      isBold: true,
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.sumActiveCost,
    },
    {
      key: 'activeCph',
      label: activeCphRowLabel,
      accent: '#38bdf8',
      isBadge: true,
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.ytdCph,
    },
    {
      key: 'teamRoi',
      label: 'Monthly Team ROI (x)',
      accent: '#10b981',
      isBadge: true,
      format: (v) => (v === 0 ? '—' : `${v.toFixed(1)}x`),
      ytdVal: summary.avgTeamRoi,
    },
    {
      key: 'agencyCostSaved',
      label: 'Est. Agency Fee Saved (Internal)',
      accent: '#34d399',
      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
      ytdVal: summary.sumAgencySaved,
    },
  ];

  const renderMetricRow = (row, monthValueFn) => (
    <tr key={row.key}>
      <td
        style={{
          position: 'sticky',
          left: 0,
          zIndex: 1,
          background: stickyBg,
          padding: row.isSubRow ? '8px 14px 8px 28px' : '9px 14px 9px 18px',
          fontWeight: row.isBold || row.isBadge ? 700 : 500,
          fontSize: row.isSubRow ? '12px' : '12.5px',
          color: row.isBold || row.isBadge ? textColor : mutedColor,
          borderBottom: rowBorder,
          boxShadow: `inset 3px 0 0 ${row.accent}`,
          whiteSpace: 'nowrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <span>{row.label}</span>
          {row.expandable && (
            <button
              type="button"
              onClick={() => setShowChannelCtc((prev) => !prev)}
              style={{
                padding: '2px 7px',
                borderRadius: '5px',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                background: showChannelCtc ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                color: '#38bdf8',
                fontSize: '10.5px',
                fontWeight: 700,
                cursor: 'pointer',
                lineHeight: 1.3,
              }}
            >
              {showChannelCtc ? '− Channel CTC/mo' : '+ Channel CTC/mo'}
            </button>
          )}
        </div>
      </td>
      {monthSeries.map((m) => {
        const rawVal = monthValueFn(m);
        return (
          <td
            key={m.month}
            style={{
              textAlign: 'right',
              padding: row.isSubRow ? '8px 12px' : '9px 12px',
              borderBottom: rowBorder,
              fontVariantNumeric: 'tabular-nums',
              fontWeight: row.isBold || row.isBadge ? 700 : 500,
              fontSize: row.isSubRow ? '12px' : '12.5px',
              color: rawVal === 0 ? mutedColor : row.isBadge ? row.accent : textColor,
              opacity: rawVal === 0 ? 0.35 : 1,
              whiteSpace: 'nowrap',
            }}
          >
            {row.format(rawVal)}
          </td>
        );
      })}
      <td
        style={{
          textAlign: 'right',
          padding: row.isSubRow ? '8px 18px' : '9px 18px',
          borderBottom: rowBorder,
          fontVariantNumeric: 'tabular-nums',
          fontWeight: 800,
          fontSize: row.isSubRow ? '12px' : '12.5px',
          color: row.accent,
          whiteSpace: 'nowrap',
        }}
      >
        {row.format(row.ytdVal)}
      </td>
    </tr>
  );

  return (
    <section
      className="panel"
      style={{
        marginTop: '28px',
        padding: '22px',
        borderRadius: '14px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        fontFamily: 'var(--font-body), Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <p className="kicker" style={{ marginBottom: '3px' }}>
            Financial Impact &amp; Hiring Efficiency
          </p>
          <h2 style={{ margin: 0, fontSize: '21px', letterSpacing: '-0.02em' }}>
            Cost Analysis: MoM Team ROI &amp; Cost Per Hire (CPH)
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '12.5px' }}>
            {selectedBu === 'all' ? 'All Business Units' : selectedBu} · Target Team ROI:{' '}
            <strong style={{ color: '#10b981' }}>{roiTarget}x</strong> · External Fee: 8.33% · ER Bonus: Cat A ₹50k / B ₹20k / C ₹7.5k
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '3px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              border: `1px solid ${borderColor}`,
            }}
          >
            {[
              { id: 'blended', label: 'Blended CPH (Incl. Payroll)' },
              { id: 'direct', label: 'Direct CPH (Tools + ER + Ext)' },
              { id: 'team', label: 'Team Cost Only' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setCphMode(mode.id)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: cphMode === mode.id ? '#0284c7' : 'transparent',
                  color: cphMode === mode.id ? '#ffffff' : 'inherit',
                  transition: 'all 0.15s ease',
                }}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowToolsModal((prev) => !prev)}
            style={{
              height: '38px',
              padding: '0 13px',
              borderRadius: '8px',
              background: showToolsModal
                ? 'rgba(167, 139, 250, 0.2)'
                : 'rgba(255,255,255,0.06)',
              color: '#a78bfa',
              border: '1px solid rgba(167, 139, 250, 0.45)',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            TA Tools ({toolsList.length}) · {formatInrShort(activeCostStore?.monthlyToolsCost || 0)}/mo
          </button>

          <select
            value={periodMode}
            onChange={(e) => setPeriodMode(e.target.value)}
            aria-label="Select Cost Analysis Timeline"
            style={{
              height: '38px',
              padding: '0 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              color: 'inherit',
              border: '1px solid rgba(234, 179, 8, 0.55)',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            <option value="fy26_27" style={{ background: '#0f172a', color: '#fff' }}>
              FY 2026–27 (Apr ’26 – Mar ’27)
            </option>
            <option value="fy25_26" style={{ background: '#0f172a', color: '#fff' }}>
              FY 2025–26 (Jun ’25 – Mar ’26)
            </option>
            <option value="all_from_jun25" style={{ background: '#0f172a', color: '#fff' }}>
              All Months (Jun ’25 – Mar ’27)
            </option>
          </select>
        </div>
      </div>

      {showToolsModal && (
        <div
          data-motion="reveal"
          style={{
            marginBottom: '20px',
            padding: '16px 18px',
            borderRadius: '12px',
            background: 'rgba(139, 92, 246, 0.08)',
            border: '1px solid rgba(167, 139, 250, 0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <strong style={{ fontSize: '14px', color: '#a78bfa' }}>
              Active TA Tool Subscriptions (`TA Tools` Tab)
            </strong>
            <span style={{ fontSize: '12.5px', color: mutedColor }}>
              Annual Total: <strong>{formatInrFull(activeCostStore?.annualToolsCost || 0)}</strong> · Monthly Run-Rate:{' '}
              <strong style={{ color: '#a78bfa' }}>{formatInrFull(activeCostStore?.monthlyToolsCost || 0)}/mo</strong>
            </span>
          </div>
          {toolsList.length === 0 ? (
            <p style={{ margin: 0, fontSize: '12.5px', color: mutedColor }}>
              No tool rows found in the <code>TA Tools</code> tab yet. Add Tool Name in Col A and Annual Subscription in Col B.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
              {toolsList.map((t, idx) => (
                <div
                  key={`${t.name}-${idx}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: cardBg,
                    border: `1px solid ${borderColor}`,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '4px' }}>{t.name}</div>
                  <div style={{ fontSize: '12px', color: mutedColor }}>
                    Annual: <strong style={{ color: textColor }}>{formatInrShort(t.annualCost)}</strong> · Monthly:{' '}
                    <strong style={{ color: '#a78bfa' }}>{formatInrShort(t.monthlyCost)}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Top 4 Executive KPI Cards */}
      <div
        className="cost-kpi-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '14px',
          marginBottom: '22px',
        }}
      >
        <div
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            background: subCardBg,
            border: `1px solid ${
              summary.avgTeamRoi >= roiTarget ? 'rgba(16, 185, 129, 0.4)' : 'rgba(234, 179, 8, 0.4)'
            }`,
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
            {ytdLabel} {cphMode === 'team' ? 'Team Cost ROI' : 'Team ROI'}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
            <span
              style={{
                fontSize: '28px',
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: summary.avgTeamRoi >= roiTarget ? '#10b981' : '#eab308',
              }}
            >
              <CountUpNum value={summary.avgTeamRoi} decimals={1} suffix="x" />
            </span>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '999px',
                background:
                  summary.avgTeamRoi >= roiTarget
                    ? 'rgba(16, 185, 129, 0.15)'
                    : 'rgba(234, 179, 8, 0.15)',
                color: summary.avgTeamRoi >= roiTarget ? '#10b981' : '#eab308',
              }}
            >
              Target {roiTarget}x
            </span>
          </div>
          <div style={{ fontSize: '12px', color: mutedColor, marginTop: '6px' }}>
            Weighted Value Gen: <strong>{formatInrShort(summary.sumWeightedRoiVal)}</strong> vs Payroll:{' '}
            <strong>{formatInrShort(summary.sumPayroll)}</strong>
          </div>
        </div>

        <div
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            background: subCardBg,
            border: '1px solid rgba(56, 189, 248, 0.35)',
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
            {ytdLabel} {cphModeTitle}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
            <span
              style={{
                fontSize: '28px',
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: '#38bdf8',
              }}
            >
              <CountUpNum value={summary.ytdCph} formatter={formatInrShort} />
            </span>
            <span style={{ fontSize: '12px', color: mutedColor, fontWeight: 600 }}>
              across {fmt(summary.totalJoined)} hires
            </span>
          </div>
          <div style={{ fontSize: '12px', color: mutedColor, marginTop: '6px' }}>
            {cphMode === 'team' ? 'Team Payroll:' : 'Total Spend:'}{' '}
            <strong>{formatInrShort(summary.sumActiveCost)}</strong> ({fmt(summary.totalFulltime)} FT ·{' '}
            {fmt(summary.totalIntern)} Intern)
          </div>
        </div>

        <div
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            background: subCardBg,
            border: '1px solid rgba(167, 139, 250, 0.35)',
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
            CPH by Hiring Channel
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px', fontSize: '12.5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: mutedColor }}>Internal / Campus ({summary.internalJoined}):</span>
              <strong style={{ color: '#38bdf8', fontVariantNumeric: 'tabular-nums' }}>
                {formatInrShort(summary.internalCph)}/hire
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: mutedColor }}>Employee Ref. ({summary.empReferralJoined}):</span>
              <strong style={{ color: '#eab308', fontVariantNumeric: 'tabular-nums' }}>
                {cphMode === 'team' ? '—' : `${formatInrShort(summary.referralCph)}/hire`}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: mutedColor }}>External Agency ({summary.externalJoined}):</span>
              <strong style={{ color: '#f87171', fontVariantNumeric: 'tabular-nums' }}>
                {cphMode === 'team' ? '—' : `${formatInrShort(summary.externalCph)}/hire`}
              </strong>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            background: subCardBg,
            border: '1px solid rgba(52, 211, 153, 0.35)',
          }}
        >
          <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
            Est. Agency Fees Saved (8.33%)
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
            <span
              style={{
                fontSize: '28px',
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: '#34d399',
              }}
            >
              <CountUpNum value={summary.sumAgencySaved} formatter={formatInrShort} />
            </span>
          </div>
          <div style={{ fontSize: '12px', color: mutedColor, marginTop: '6px' }}>
            Saved by closing <strong>{fmt(summary.internalJoined)}</strong> roles via Internal &amp; Campus channels
          </div>
        </div>
      </div>

      {/* Visual 1: MoM Team ROI vs Cost Per Hire Interactive Dual-Trend Visual */}
      <div
        data-motion="reveal"
        style={{
          borderRadius: '12px',
          background: subCardBg,
          border: `1px solid ${borderColor}`,
          padding: '18px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
              MoM Team ROI (x) vs. Cost Per Hire (₹)
            </h3>
            <span style={{ fontSize: '12px', color: mutedColor }}>
              Bars show monthly Cost Per Hire · Green line tracks Team ROI against the {roiTarget}x target benchmark
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#38bdf8' }}>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '3px',
                  background: 'rgba(56, 189, 248, 0.45)',
                  border: '1px solid #38bdf8',
                }}
              />
              Cost Per Hire (₹)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#10b981' }}>
              <span style={{ width: '10px', height: '3px', background: '#10b981', display: 'inline-block' }} />
              Team ROI (x)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#eab308' }}>
              <span
                style={{
                  width: '10px',
                  height: '2px',
                  borderTop: '2px dashed #eab308',
                  display: 'inline-block',
                }}
              />
              {roiTarget}x Target
            </span>
          </div>
        </div>

        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${Math.max(680, chartData.length * 88)} 230`}
            style={{ width: '100%', minWidth: '640px', height: '230px', display: 'block' }}
          >
            {(() => {
              const svgWidth = Math.max(680, chartData.length * 88);
              const topPad = 28;
              const botPad = 38;
              const plotH = 230 - topPad - botPad;
              const targetY = topPad + plotH - (roiTarget / maxRoi) * plotH;
              return (
                <g>
                  <line
                    x1={30}
                    y1={targetY}
                    x2={svgWidth - 20}
                    y2={targetY}
                    stroke="#eab308"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                    opacity="0.7"
                  />
                  <text
                    x={svgWidth - 24}
                    y={targetY - 6}
                    textAnchor="end"
                    fill="#eab308"
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {roiTarget}x ROI Target
                  </text>
                </g>
              );
            })()}

            {chartData.map((d, idx) => {
              const svgWidth = Math.max(680, chartData.length * 88);
              const colW = (svgWidth - 60) / Math.max(1, chartData.length);
              const cx = 30 + idx * colW + colW / 2;
              const topPad = 28;
              const botPad = 38;
              const plotH = 230 - topPad - botPad;
              const barH = maxCph > 0 ? (d.activeCph / maxCph) * plotH : 0;
              const barY = topPad + plotH - barH;
              const barW = Math.min(38, colW * 0.48);

              return (
                <g key={d.month}>
                  <rect
                    x={cx - barW / 2}
                    y={barY}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx="5"
                    fill="rgba(56, 189, 248, 0.25)"
                    stroke="#38bdf8"
                    strokeWidth="1"
                  />
                  {d.activeCph > 0 && (
                    <text
                      x={cx}
                      y={Math.max(14, barY - 6)}
                      textAnchor="middle"
                      fill="#38bdf8"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {formatInrShort(d.activeCph)}
                    </text>
                  )}
                  <text
                    x={cx}
                    y={230 - 14}
                    textAnchor="middle"
                    fill={mutedColor}
                    fontSize="11"
                    fontWeight="600"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}

            {(() => {
              const svgWidth = Math.max(680, chartData.length * 88);
              const colW = (svgWidth - 60) / Math.max(1, chartData.length);
              const topPad = 28;
              const botPad = 38;
              const plotH = 230 - topPad - botPad;

              const pts = chartData.map((d, idx) => {
                const cx = 30 + idx * colW + colW / 2;
                const cy = topPad + plotH - (Math.min(d.teamRoi, maxRoi) / maxRoi) * plotH;
                return { cx, cy, roi: d.teamRoi, month: d.month };
              });

              const pathD = pts
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`)
                .join(' ');

              return (
                <g>
                  {pts.length > 1 && (
                    <path d={pathD} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                  )}
                  {pts.map((p) => (
                    <g key={`pt-${p.month}`}>
                      <circle
                        cx={p.cx}
                        cy={p.cy}
                        r="4.5"
                        fill={p.roi >= roiTarget ? '#10b981' : '#eab308'}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      />
                      {p.roi > 0 && (
                        <text
                          x={p.cx}
                          y={Math.max(14, p.cy - 9)}
                          textAnchor="middle"
                          fill={p.roi >= roiTarget ? '#10b981' : '#eab308'}
                          fontSize="11"
                          fontWeight="800"
                        >
                          {p.roi.toFixed(1)}x
                        </text>
                      )}
                    </g>
                  ))}
                </g>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* Visual 2: Sleek Borderless Monthly Cost & ROI Breakdown Table */}
      <div
        data-motion="reveal"
        style={{
          borderRadius: '12px',
          background: subCardBg,
          border: `1px solid ${borderColor}`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '14px 18px',
            borderBottom: `1px solid ${borderColor}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.02)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>
              Monthly Cost Breakdown, Team ROI &amp; CPH Matrix
            </h3>
            <span style={{ fontSize: '12px', color: mutedColor, fontWeight: 500 }}>
              · Fixed Payroll &amp; Tools + Col R (`Hiring Cost_ER_External`)
            </span>
          </div>
        </div>

        <div className="table-scroll" style={{ width: '100%', overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              minWidth: `${290 + displayedMonths.length * 86}px`,
              borderCollapse: 'collapse',
              fontSize: '12.5px',
            }}
          >
            <thead>
              <tr style={{ background: headerBg }}>
                <th
                  style={{
                    textAlign: 'left',
                    padding: '11px 16px',
                    position: 'sticky',
                    left: 0,
                    zIndex: 3,
                    background: '#162033',
                    minWidth: '255px',
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: mutedColor,
                    borderBottom: `1px solid ${borderColor}`,
                  }}
                >
                  Cost &amp; ROI Metric
                </th>
                {monthSeries.map((m) => (
                  <th
                    key={m.month}
                    style={{
                      textAlign: 'right',
                      padding: '11px 12px',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: mutedColor,
                      borderBottom: `1px solid ${borderColor}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {m.label}
                  </th>
                ))}
                <th
                  style={{
                    textAlign: 'right',
                    padding: '11px 18px',
                    minWidth: '115px',
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#38bdf8',
                    borderBottom: `1px solid ${borderColor}`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {ytdLabel}
                </th>
              </tr>
            </thead>
            <tbody>
              {renderMetricRow(
                {
                  key: 'joined',
                  label: 'Total Joinings',
                  accent: '#38bdf8',
                  expandable: true,
                  format: (v) => (v === 0 ? '—' : fmt(v)),
                  ytdVal: summary.totalJoined,
                },
                (m) => m.joined || 0
              )}

              {showChannelCtc &&
                CHANNEL_CTC_LIST.map((ch) =>
                  renderMetricRow(
                    {
                      key: `ch-ctc-${ch.key}`,
                      label: ch.label,
                      accent: ch.accent,
                      isSubRow: true,
                      format: (v) => (v === 0 ? '—' : formatInrShort(v)),
                      ytdVal: summary.channelMonthlyCtcTotals[ch.key] || 0,
                    },
                    (m) => m.channelMonthlyCtc?.[ch.key] || 0
                  )
                )}

              {postJoinRows.map((row) => renderMetricRow(row, (m) => m[row.key] || 0))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
/* ---------- Channel Analysis Section ---------- */

function ChannelAnalysisSection({ 
  channelBreakdown = {}, channelBreakdownByBu = {}, 
  currentChannelBreakdown = {}, currentChannelBreakdownByBu = {}, 
  channelEfficiencyOverall = {}, channelEfficiencyOverallByBu = {},
  channelEfficiencyMonthly = {}, channelEfficiencyMonthlyByBu = {},
  channelMomSeries = [], channelMomByBu = {}, 
  selectedBu 
}) {
  
  const [effMode, setEffMode] = useState('overall');
  const [selectedMonth, setSelectedMonth] = useState('2026-03');
  const [channelViewMode, setChannelViewMode] = useState('area_lines'); // 'area_lines' | 'line_only' | 'cumulative'
  const [hoveredChannelIdx, setHoveredChannelIdx] = useState(null);

  const trendWrapRef = useRef(null);
  const [trendWidth, setTrendWidth] = useState(1120);

  const activeOverall = useMemo(() => {
    if (selectedBu === 'all') return channelBreakdown;
    return (channelBreakdownByBu && channelBreakdownByBu[selectedBu]) || {};
  }, [channelBreakdown, channelBreakdownByBu, selectedBu]);

  const activeCurrent = useMemo(() => {
    if (selectedBu === 'all') return currentChannelBreakdown;
    return (currentChannelBreakdownByBu && currentChannelBreakdownByBu[selectedBu]) || {};
  }, [currentChannelBreakdown, currentChannelBreakdownByBu, selectedBu]);

  const availableMonths = useMemo(() => {
    const rawMap = selectedBu === 'all' ? channelEfficiencyMonthly : (channelEfficiencyMonthlyByBu[selectedBu] || {});
    return Object.keys(rawMap).sort();
  }, [channelEfficiencyMonthly, channelEfficiencyMonthlyByBu, selectedBu]);

  useEffect(() => {
    if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[availableMonths.length - 1]);
    }
  }, [availableMonths, selectedMonth]);

  const activeEfficiencyList = useMemo(() => {
    const keys = ['Internal', 'Business Reference', 'Campus', 'Careers Page', 'Employee Referrals', 'External'];
    let rawData = {};
    if (effMode === 'overall') {
      rawData = selectedBu === 'all' ? channelEfficiencyOverall : (channelEfficiencyOverallByBu[selectedBu] || {});
    } else {
      const monthlyMap = selectedBu === 'all' ? channelEfficiencyMonthly : (channelEfficiencyMonthlyByBu[selectedBu] || {});
      rawData = monthlyMap[selectedMonth] || {};
    }

    return keys.map((ch) => {
      const stats = rawData[ch] || { applied: 0, joined: 0 };
      const applied = stats.applied || 0;
      const joined = stats.joined || 0;
      const rate = applied > 0 ? Math.round((joined / applied) * 1000) / 10 : 0;
      return { channel: ch, applied, joined, rate };
    }).sort((a, b) => b.rate - a.rate);
  }, [effMode, selectedBu, channelEfficiencyOverall, channelEfficiencyOverallByBu, channelEfficiencyMonthly, channelEfficiencyMonthlyByBu, selectedMonth]);

  const activeMomSeries = useMemo(() => {
    if (selectedBu === 'all') return channelMomSeries;
    return (channelMomByBu && channelMomByBu[selectedBu]) || [];
  }, [channelMomSeries, channelMomByBu, selectedBu]);

  useEffect(() => {
    const el = trendWrapRef.current;
    if (!el) return;

    const syncWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width || el.clientWidth);
      if (w > 0) setTrendWidth(w);
    };

    syncWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', syncWidth);
    return () => window.removeEventListener('resize', syncWidth);
  }, [activeMomSeries.length]);

  const trendRows = useMemo(() => {
    const sorted = [...(activeMomSeries || [])]
      .filter((d) => d && d.month)
      .sort((a, b) => String(a.month).localeCompare(String(b.month)));

    let runInt = 0;
    let runRef = 0;
    let runExt = 0;
    let runRefExt = 0;
    let runOverall = 0;

    return sorted.map((d, idx) => {
      const internalGroup = Number(d.internalGroup || 0);
      const businessReference = Number(d.businessReference || 0);
      const external = Number(d.external || 0);
      const refPlusExt = businessReference + external;
      const overall = Number(d.overall ?? d.total ?? internalGroup + refPlusExt);

      runInt += internalGroup;
      runRef += businessReference;
      runExt += external;
      runRefExt += refPlusExt;
      runOverall += overall;

      const isCum = channelViewMode === 'cumulative';
      return {
        idx,
        month: d.month,
        internalGroup: isCum ? runInt : internalGroup,
        businessReference: isCum ? runRef : businessReference,
        external: isCum ? runExt : external,
        refPlusExt: isCum ? runRefExt : refPlusExt,
        overall: isCum ? runOverall : overall,
        raw: d,
      };
    });
  }, [activeMomSeries, channelViewMode]);

  const keys = ['Internal', 'Business Reference', 'Campus', 'Careers Page', 'Employee Referrals', 'External'];

  const overallList = useMemo(() => {
    const total = Object.values(activeOverall).reduce((a, b) => a + b, 0);
    return keys.map((ch) => {
      const count = activeOverall[ch] || 0;
      const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
      return { channel: ch, count, pct };
    }).sort((a, b) => b.count - a.count);
  }, [activeOverall]);

  const currentList = useMemo(() => {
    const total = Object.values(activeCurrent).reduce((a, b) => a + b, 0);
    return keys.map((ch) => {
      const count = activeCurrent[ch] || 0;
      const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
      return { channel: ch, count, pct };
    }).sort((a, b) => b.count - a.count);
  }, [activeCurrent]);

  const totalJoinings = useMemo(() => {
    return Object.values(activeOverall).reduce((a, b) => a + b, 0);
  }, [activeOverall]);

  const internalJoinings = useMemo(() => {
    return (activeOverall['Internal'] || 0) + 
           (activeOverall['Campus'] || 0) + 
           (activeOverall['Careers Page'] || 0) + 
           (activeOverall['Employee Referrals'] || 0);
  }, [activeOverall]);

  const internalContributionPct = useMemo(() => {
    if (totalJoinings === 0) return 0;
    return Math.round((internalJoinings / totalJoinings) * 1000) / 10;
  }, [internalJoinings, totalJoinings]);

  const colors = ['#38bdf8', '#34d399', '#facc15', '#a78bfa', '#fb923c', '#f472b6'];

  const width = Math.max(trendWidth - 8, trendRows.length > 22 ? trendRows.length * 56 : 0);
  const height = 320;
  const padL = channelViewMode === 'cumulative' ? 54 : 46;
  const padR = 28;
  const padT = 36;
  const padB = 42;
  const plotW = Math.max(240, width - padL - padR);
  const plotH = Math.max(140, height - padT - padB);

  const maxVal = Math.max(
    10,
    ...trendRows.flatMap((d) => [d.overall, d.internalGroup, d.businessReference, d.external, d.refPlusExt])
  );

  // Keep 30-step intervals in monthly view; scale cleanly to ~6-8 ticks in Cumulative view
  const stepVal =
    channelViewMode === 'cumulative'
      ? maxVal <= 1000
        ? 200
        : maxVal <= 2500
          ? 500
          : maxVal <= 5000
            ? 1000
            : 2000
      : maxVal > 600
        ? 60
        : 30;

  const yMax = Math.ceil(maxVal / stepVal) * stepVal;
  const tickCount = Math.round(yMax / stepVal);

  const getX = (i) =>
    trendRows.length <= 1 ? padL + plotW / 2 : padL + (i / (trendRows.length - 1)) * plotW;
  const getY = (val) => padT + plotH - (Math.max(0, Number(val || 0)) / yMax) * plotH;

  const buildSmoothPath = (pts) => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let path = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? i : i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return path;
  };

  const buildAreaPath = (pts, baseY) => {
    if (!pts.length) return '';
    const linePath = buildSmoothPath(pts);
    return `${linePath} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;
  };

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const borderColor = 'rgba(255, 255, 255, 0.12)';
  const textColor = '#f8fafc';
  const axisTextColor = '#94a3b8';
  const gridColor = 'rgba(255,255,255,0.08)';

  const baselineY = padT + plotH;
  const showAreas = channelViewMode === 'area_lines' || channelViewMode === 'cumulative';
  const labelStride = trendRows.length > 22 ? 2 : 1;
  const overallPts = trendRows.map((d, i) => ({ x: getX(i), y: getY(d.overall) }));
  const refExtPts = trendRows.map((d, i) => ({ x: getX(i), y: getY(d.refPlusExt) }));
  const intPts = trendRows.map((d, i) => ({ x: getX(i), y: getY(d.internalGroup) }));
  const busPts = trendRows.map((d, i) => ({ x: getX(i), y: getY(d.businessReference) }));
  const extPts = trendRows.map((d, i) => ({ x: getX(i), y: getY(d.external) }));

  return (
    <section
      className="panel"
      style={{
        marginTop: '28px',
        padding: '22px',
        borderRadius: '12px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
      }}
    >
      <style jsx>{`
        .channel-analysis-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.45fr);
          gap: 18px;
          align-items: stretch;
          width: 100%;
        }
        @media (max-width: 1024px) {
          .channel-analysis-grid {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          }
          .channel-eff-card {
            grid-column: 1 / -1;
          }
        }
        @media (max-width: 680px) {
          .channel-analysis-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '22px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '22px' }}>Channel Analysis</h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '13px' }}>
            {selectedBu === 'all' ? 'All Business Units' : selectedBu} · Joining distribution &amp; conversion efficiency
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '8px 14px', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.35)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#38bdf8', display: 'block', fontWeight: 600 }}>Total Joinings</span>
            <strong style={{ fontSize: '18px', color: '#38bdf8' }}><CountUpNum value={totalJoinings} /></strong>
          </div>
          <div style={{ padding: '8px 14px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#10b981', display: 'block', fontWeight: 600 }}>Internal Joinings</span>
            <strong style={{ fontSize: '18px', color: '#10b981' }}><CountUpNum value={internalJoinings} /></strong>
          </div>
          <div style={{ padding: '8px 14px', borderRadius: '8px', background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.35)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#eab308', display: 'block', fontWeight: 600 }}>Internal Contr.</span>
            <strong style={{ fontSize: '18px', color: '#eab308' }}><CountUpNum value={internalContributionPct} decimals={1} suffix="%" /></strong>
          </div>
        </div>
      </div>

      <div className="channel-analysis-grid">
        <div
          style={{
            minWidth: 0,
            padding: '18px',
            borderRadius: '10px',
            background: 'rgba(15, 23, 42, 0.16)',
            border: `1px solid ${borderColor}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 16px', fontSize: '15px', fontWeight: 600 }}>Overall Joinings by Channel</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {overallList.map((item, idx) => {
                const barColor = colors[idx % colors.length];
                return (
                  <div key={item.channel} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 500, gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: barColor, display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.channel}</span>
                      </span>
                      <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        <b>{fmt(item.count)}</b> <span style={{ color: axisTextColor, fontSize: '11px' }}>({item.pct}%)</span>
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${item.pct}%`, height: '100%', background: barColor, borderRadius: '3px', transition: 'width 840ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          style={{
            minWidth: 0,
            padding: '18px',
            borderRadius: '10px',
            background: 'rgba(15, 23, 42, 0.16)',
            border: `1px solid ${borderColor}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 16px', fontSize: '15px', fontWeight: 600 }}>Current Month Channel View</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {currentList.map((item, idx) => {
                const barColor = colors[idx % colors.length];
                return (
                  <div key={item.channel} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 500, gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: barColor, display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.channel}</span>
                      </span>
                      <span style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        <b>{fmt(item.count)}</b> <span style={{ color: axisTextColor, fontSize: '11px' }}>({item.pct}%)</span>
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${item.pct}%`, height: '100%', background: barColor, borderRadius: '3px', transition: 'width 840ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="channel-eff-card"
          style={{
            minWidth: 0,
            padding: '18px',
            borderRadius: '10px',
            background: 'rgba(15, 23, 42, 0.16)',
            border: `1px solid ${borderColor}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600 }}>Channel Conversion Efficiency</h3>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <select 
                  value={effMode} 
                  onChange={(e) => setEffMode(e.target.value)}
                  style={{ padding: '4px 8px', borderRadius: '6px', background: 'rgba(255,255,255,0.1)', color: 'inherit', border: `1px solid ${borderColor}`, fontSize: '11px', cursor: 'pointer' }}
                >
                  <option value="overall" style={{ background: '#0f172a', color: '#fff' }}>Overall</option>
                  <option value="monthly" style={{ background: '#0f172a', color: '#fff' }}>Monthly</option>
                </select>

                {effMode === 'monthly' && availableMonths.length > 0 && (
                  <select 
                    value={selectedMonth} 
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    style={{ padding: '4px 8px', borderRadius: '6px', background: 'rgba(255,255,255,0.1)', color: 'inherit', border: `1px solid ${borderColor}`, fontSize: '11px', cursor: 'pointer' }}
                  >
                    {availableMonths.map((ym) => (
                      <option key={ym} value={ym} style={{ background: '#0f172a', color: '#fff' }}>
                        {formatYearMonth(ym)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeEfficiencyList.map((item, idx) => {
                const barColor = colors[idx % colors.length];
                return (
                  <div key={item.channel} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: 500, gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: barColor, display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.channel}</span>
                      </span>
                      <span style={{ whiteSpace: 'nowrap', flexShrink: 0, fontSize: '11px', color: axisTextColor }}>
                        <b>{fmt(item.joined)}</b> joined / {fmt(item.applied)} apps (<strong style={{ color: '#38bdf8' }}>{item.rate}%</strong>)
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, item.rate * 2)}%`, height: '100%', background: barColor, borderRadius: '3px', transition: 'width 840ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          style={{
            minWidth: 0,
            maxWidth: '100%',
            overflow: 'hidden',
            padding: '18px',
            borderRadius: '10px',
            background: 'rgba(15, 23, 42, 0.16)',
            border: `1px solid ${borderColor}`,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gridColumn: '1 / -1',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600 }}>MoM Grouped Channel Trend</h3>
              <span style={{ fontSize: '11px', color: axisTextColor }}>
                Area fills: Overall &amp; (Business Ref. + External) · Lines: Internal Group, Business Ref., External
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', fontSize: '12px', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#cbd5e1' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: 'rgba(148,163,184,0.55)', display: 'inline-block' }} />
                Overall (Area)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#fbbf24' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: 'rgba(245,158,11,0.65)', display: 'inline-block' }} />
                Business Ref. + External (Area)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#38bdf8' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#38bdf8', display: 'inline-block' }} />
                Internal Group
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#34d399' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#34d399', display: 'inline-block' }} />
                Business Ref.
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#fb923c' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#fb923c', display: 'inline-block' }} />
                External
              </span>

              <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', padding: '2px', gap: '2px' }}>
                {[
                  { id: 'area_lines', label: 'Area + Lines' },
                  { id: 'line_only', label: 'Line Only' },
                  { id: 'cumulative', label: 'Cumulative' },
                ].map((m) => {
                  const active = channelViewMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChannelViewMode(m.id)}
                      style={{
                        border: 'none',
                        borderRadius: '4px',
                        padding: '3px 8px',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: active ? '#059669' : 'transparent',
                        color: active ? '#ffffff' : axisTextColor,
                      }}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {trendRows.length === 0 ? (
            <p className="muted" style={{ textAlign: 'center', padding: '50px 0' }}>No channel trend data available for this Business Unit.</p>
          ) : (
            <div
              ref={trendWrapRef}
              className="table-scroll"
              style={{ position: 'relative', width: '100%', maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: '6px' }}
            >
              {hoveredChannelIdx !== null && trendRows[hoveredChannelIdx] && (
                <div
                  style={{
                    position: 'sticky',
                    left: '12px',
                    top: '8px',
                    zIndex: 2,
                    pointerEvents: 'none',
                    display: 'inline-block',
                    background: 'rgba(15, 23, 42, 0.92)',
                    border: `1px solid ${borderColor}`,
                    borderRadius: '7px',
                    padding: '6px 10px',
                    fontSize: '11px',
                    marginBottom: '-28px',
                  }}
                >
                  <strong>{formatYearMonth(trendRows[hoveredChannelIdx].month)}</strong>
                  {' · '}Overall: <b>{fmt(trendRows[hoveredChannelIdx].overall)}</b>
                  {' · '}Ref + Ext: <b style={{ color: '#fbbf24' }}>{fmt(trendRows[hoveredChannelIdx].refPlusExt)}</b>
                  {' · '}Int: <span style={{ color: '#38bdf8' }}>{fmt(trendRows[hoveredChannelIdx].internalGroup)}</span>
                  {' · '}Ref: <span style={{ color: '#34d399' }}>{fmt(trendRows[hoveredChannelIdx].businessReference)}</span>
                  {' · '}Ext: <span style={{ color: '#fb923c' }}>{fmt(trendRows[hoveredChannelIdx].external)}</span>
                </div>
              )}

              <svg
                viewBox={`0 0 ${width} ${height}`}
                style={{ width: '100%', minWidth: `${width}px`, height: 'auto', display: 'block' }}
                onMouseLeave={() => setHoveredChannelIdx(null)}
              >
                <defs>
                  <linearGradient id="chOverallFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="chRefExtFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.03" />
                  </linearGradient>
                </defs>

                {Array.from({ length: tickCount + 1 }, (_, idx) => {
                  const val = idx * stepVal;
                  const y = getY(val);
                  return (
                    <g key={val}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={width - padR}
                        y2={y}
                        stroke={idx === 0 ? 'rgba(148,163,184,0.22)' : gridColor}
                        strokeDasharray={idx === 0 ? undefined : '4 4'}
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill={idx === 0 ? textColor : axisTextColor}
                        fontSize="11"
                        fontWeight={val % (stepVal * 2) === 0 ? '600' : '500'}
                      >
                        {fmt(val)}
                      </text>
                    </g>
                  );
                })}

                {showAreas && trendRows.length > 0 && (
                  <>
                    <path d={buildAreaPath(overallPts, baselineY)} fill="url(#chOverallFill)" />
                    <path d={buildSmoothPath(overallPts)} fill="none" stroke="rgba(186, 230, 253, 0.55)" strokeWidth="1.4" strokeDasharray="2 2" />

                    <path d={buildAreaPath(refExtPts, baselineY)} fill="url(#chRefExtFill)" />
                    <path d={buildSmoothPath(refExtPts)} fill="none" stroke="rgba(251, 191, 36, 0.72)" strokeWidth="1.4" strokeDasharray="2 2" />
                  </>
                )}

                {trendRows.length > 1 && (
                  <>
                    <path d={buildSmoothPath(intPts)} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
                    <path d={buildSmoothPath(busPts)} fill="none" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
                    <path d={buildSmoothPath(extPts)} fill="none" stroke="#fb923c" strokeWidth="2.2" strokeLinecap="round" />
                  </>
                )}

                {trendRows.map((d, i) => {
                  const x = getX(i);
                  const yOv = getY(d.overall);
                  const yInt = getY(d.internalGroup);
                  const yBus = getY(d.businessReference);
                  const yExt = getY(d.external);
                  const yRefExt = getY(d.refPlusExt);
                  const showX = i === 0 || i === trendRows.length - 1 || i % labelStride === 0;
                  const colW = trendRows.length > 1 ? plotW / (trendRows.length - 1) : plotW;

                  return (
                    <g key={d.month}>
                      {showX && (
                        <text x={x} y={height - 12} textAnchor="middle" fill={axisTextColor} fontSize="11" fontWeight="500">
                          {formatYearMonth(d.month)}
                        </text>
                      )}

                      {showAreas && (
                        <>
                          <circle cx={x} cy={yOv} r="2.4" fill="#cbd5e1" />
                          <text x={x} y={yOv - 9} textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700">
                            {d.overall}
                          </text>

                          <circle cx={x} cy={yRefExt} r="2.4" fill="#fbbf24" />
                          {d.refPlusExt > 0 && (
                            <text x={x} y={yRefExt - 7} textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="600">
                              {d.refPlusExt}
                            </text>
                          )}
                        </>
                      )}

                      <circle cx={x} cy={yInt} r="3.8" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
                      {d.internalGroup > 0 && (
                        <text x={x} y={yInt - 8} textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="700">
                          {d.internalGroup}
                        </text>
                      )}

                      <circle cx={x} cy={yBus} r="3.5" fill="#34d399" stroke="#0f172a" strokeWidth="1.5" />
                      {d.businessReference > 0 && (
                        <text x={x} y={yBus - 7} textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="700">
                          {d.businessReference}
                        </text>
                      )}

                      <circle cx={x} cy={yExt} r="3.5" fill="#fb923c" stroke="#0f172a" strokeWidth="1.5" />
                      {d.external > 0 && (
                        <text x={x} y={Math.min(baselineY - 4, yExt + 14)} textAnchor="middle" fill="#fb923c" fontSize="10" fontWeight="700">
                          {d.external}
                        </text>
                      )}

                      <rect
                        x={x - colW / 2}
                        y={padT}
                        width={Math.max(20, colW)}
                        height={plotH}
                        fill="transparent"
                        onMouseEnter={() => setHoveredChannelIdx(i)}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}

/* ---------- Compact Clickable Number Pill for Recruiter Table ---------- */

function RecClickPill({ value, color, onClick, title }) {
  const numVal = Number(value) || 0;
  if (numVal <= 0 || !onClick) {
    return <span style={{ color, fontWeight: 600 }}>{fmt(numVal)}</span>;
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={title || 'Click to view candidates'}
      style={{
        background: color === '#38bdf8' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(16, 185, 129, 0.14)',
        border: `1px solid ${color === '#38bdf8' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(16, 185, 129, 0.45)'}`,
        borderRadius: '5px',
        padding: '1px 6px',
        color,
        fontWeight: 700,
        fontSize: '12px',
        lineHeight: 1.25,
        cursor: 'pointer',
      }}
    >
      {fmt(numVal)}
    </button>
  );
}

/* ---------- Recruiter Performance Section ---------- */

function RecruiterPerformanceSection({
  recruiterPerformance,
  recruiterPerformanceByBu = {},
  momSeries = [],
  selectedBu,
  onOpenCandidateModal
}) {
  const [viewScope, setViewScope] = useState('qtd');
  const [channelScope, setChannelScope] = useState('all');

  const activePerf = useMemo(() => {
    if (selectedBu !== 'all' && recruiterPerformanceByBu && recruiterPerformanceByBu[selectedBu]) {
      return recruiterPerformanceByBu[selectedBu];
    }
    return recruiterPerformance || {
      months: [],
      quarterMonths: [],
      sheetTotals: {},
      recruiters: []
    };
  }, [recruiterPerformance, recruiterPerformanceByBu, selectedBu]);

  const displayedMonths = useMemo(() => {
    if (viewScope === 'qtd') {
      return activePerf.quarterMonths || [];
    }
    return activePerf.months || [];
  }, [viewScope, activePerf]);

  const roiTarget = 15;

  const currentYm = useMemo(() => todayIST().slice(0, 7), []);
  const elapsedMonthsForAvg = useMemo(() => {
    const elapsed = displayedMonths.filter((ym) => ym <= currentYm);
    return elapsed.length > 0 ? elapsed : displayedMonths;
  }, [displayedMonths, currentYm]);

  const groupedRecruiters = useMemo(() => {
    const list = Array.isArray(activePerf.recruiters) ? activePerf.recruiters : [];
    const lateral = list.filter((r) => norm(r.hiringType) !== 'bulk');
    const bulk = list.filter((r) => norm(r.hiringType) === 'bulk');
    return [
      { key: 'Lateral', label: 'Lateral Hiring Recruiters', color: '#38bdf8', items: lateral },
      { key: 'Bulk', label: 'Bulk Hiring Recruiters', color: '#a78bfa', items: bulk },
    ].filter((g) => g.items.length > 0);
  }, [activePerf]);

  const getRecChannelData = useCallback((r) => {
    if (channelScope !== 'all' && r.byChannel && r.byChannel[channelScope]) {
      return r.byChannel[channelScope];
    }
    if (r.byChannel && r.byChannel.all) {
      return r.byChannel.all;
    }
    return r;
  }, [channelScope]);

  const getRecruiterAvgRoi = useCallback((chNode) => {
    if (!chNode || !chNode.byMonth || elapsedMonthsForAvg.length === 0) return 0;
    let sum = 0;
    elapsedMonthsForAvg.forEach((ym) => {
      const mStat = chNode.byMonth[ym];
      sum += Number(mStat?.roi || 0);
    });
    return Math.round((sum / elapsedMonthsForAvg.length) * 10) / 10;
  }, [elapsedMonthsForAvg]);

  const getRecruiterPeriodTarget = useCallback((r) => {
    const mTarget = Number(r.monthlyTarget ?? r.target ?? 0);
    if (viewScope === 'qtd') {
      return Number(r.quarterlyTarget ?? mTarget * 3);
    }
    return Number(r.overallTarget ?? mTarget * Math.max(1, displayedMonths.length));
  }, [viewScope, displayedMonths.length]);

  const activeSheetTotals = useMemo(() => {
    const st = activePerf.sheetTotals || {};
    if (channelScope !== 'all' && st.byChannel && st.byChannel[channelScope]) {
      return st.byChannel[channelScope];
    }
    if (st.byChannel && st.byChannel.all) {
      return st.byChannel.all;
    }
    return st;
  }, [activePerf, channelScope]);

  const summaryKpis = useMemo(() => {
    const list = Array.isArray(activePerf.recruiters) ? activePerf.recruiters : [];
    let totalTarget = 0;
    let sumRecOffered = 0;
    let sumRecJoined = 0;
    let metTargetCount = 0;

    list.forEach((r) => {
      const chNode = getRecChannelData(r);
      const bucket = viewScope === 'qtd' ? (chNode.qtd || {}) : (chNode.overall || {});
      const avgRoi = getRecruiterAvgRoi(chNode);
      totalTarget += getRecruiterPeriodTarget(r);
      sumRecOffered += bucket.offered || 0;
      sumRecJoined += bucket.joined || 0;
      if (avgRoi >= roiTarget) metTargetCount++;
    });

    const directPeriod = viewScope === 'qtd' ? activeSheetTotals.qtd : activeSheetTotals.overall;
    const totalOffered = directPeriod && typeof directPeriod.offered === 'number' ? directPeriod.offered : sumRecOffered;
    const totalJoined = directPeriod && typeof directPeriod.joined === 'number' ? directPeriod.joined : sumRecJoined;

    const unlistedPeriod = viewScope === 'qtd' ? activeSheetTotals.unlistedQtd : activeSheetTotals.unlistedOverall;
    const unlistedOffered = unlistedPeriod ? (unlistedPeriod.offered || 0) : Math.max(0, totalOffered - sumRecOffered);
    const unlistedJoined = unlistedPeriod ? (unlistedPeriod.joined || 0) : Math.max(0, totalJoined - sumRecJoined);

    return {
      totalTarget,
      totalOffered,
      totalJoined,
      unlistedOffered,
      unlistedJoined,
      metTargetCount,
      totalRecruiters: list.length
    };
  }, [activePerf, viewScope, roiTarget, getRecChannelData, getRecruiterAvgRoi, getRecruiterPeriodTarget, activeSheetTotals]);

  const selectedChannelLabel = useMemo(() => {
    const hit = REC_CHANNEL_OPTIONS.find((o) => o.key === channelScope);
    return hit ? hit.label : 'Overall (All Channels)';
  }, [channelScope]);

  const momByMonthMap = useMemo(() => {
    const map = {};
    (momSeries || []).forEach((item) => {
      if (item && item.month) map[item.month] = item;
    });
    return map;
  }, [momSeries]);

  const allListedRecruiterNames = useMemo(() => {
    return (activePerf.recruiters || []).map((r) => r.name);
  }, [activePerf]);

  const handleOpenRecModal = useCallback(({ recruiterName, recruiterNamesList, unlistedOnly, monthsList, metricType, labelPrefix }) => {
    if (!onOpenCandidateModal) return;
    const isOffered = metricType === 'momOffered';
    const rawPool = [];

    (monthsList || []).forEach((ym) => {
      const mItem = momByMonthMap[ym];
      if (!mItem) return;
      const list = isOffered ? (mItem.offeredCandidates || []) : (mItem.joinedCandidates || []);
      rawPool.push(...list);
    });

    const filtered = rawPool.filter((c) => {
      if (selectedBu !== 'all' && c.businessUnit !== selectedBu) return false;
      if (channelScope !== 'all' && normalizeCandidateChannelGroup(c.channel) !== channelScope) return false;

      if (unlistedOnly) {
        return !allListedRecruiterNames.some((rn) => recruiterNamesMatch(c.recruiter, rn));
      }
      if (Array.isArray(recruiterNamesList) && recruiterNamesList.length > 0) {
        return recruiterNamesList.some((rn) => recruiterNamesMatch(c.recruiter, rn));
      }
      if (recruiterName) {
        return recruiterNamesMatch(c.recruiter, recruiterName);
      }
      return true;
    });

    const subtitleParts = [
      selectedBu === 'all' ? 'All Business Units' : selectedBu,
      selectedChannelLabel,
    ];

    onOpenCandidateModal({
      title: `${labelPrefix} — ${isOffered ? 'Offered Candidates' : 'Joined Candidates'}`,
      subtitle: subtitleParts.join(' · '),
      candidates: filtered,
      metricType,
    });
  }, [onOpenCandidateModal, momByMonthMap, selectedBu, channelScope, selectedChannelLabel, allListedRecruiterNames]);

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const borderColor = 'rgba(255, 255, 255, 0.12)';
  const textColor = '#f8fafc';
  const mutedColor = '#94a3b8';

  const renderRoiBadge = (roiVal, targetBench) => {
    const val = Number(roiVal) || 0;
    const isMet = val >= targetBench;
    const isMid = val >= targetBench * 0.5 && val < targetBench;
    const bg = isMet
      ? 'rgba(16, 185, 129, 0.16)'
      : isMid
      ? 'rgba(234, 179, 8, 0.16)'
      : 'rgba(148, 163, 184, 0.14)';
    const border = isMet ? '#10b981' : isMid ? '#eab308' : 'rgba(148, 163, 184, 0.35)';
    const color = isMet ? '#10b981' : isMid ? '#eab308' : mutedColor;

    return (
      <span
        style={{
          display: 'inline-block',
          padding: '2px 8px',
          borderRadius: '999px',
          background: bg,
          border: `1px solid ${border}`,
          color,
          fontWeight: 700,
          fontSize: '11.5px',
          lineHeight: 1.3,
        }}
      >
        {val.toFixed(1)}x
      </span>
    );
  };

  return (
    <section
      className="panel rec-perf-panel"
      style={{
        marginTop: '28px',
        padding: '20px 22px',
        borderRadius: '12px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
      }}
    >
      <style jsx>{`
        .rec-compact-table th {
          padding: 8px 10px !important;
          font-size: 12px !important;
        }
        .rec-compact-table td {
          padding: 6px 10px !important;
          font-size: 12.5px !important;
          line-height: 1.25 !important;
          vertical-align: middle !important;
        }
      `}</style>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          paddingBottom: '16px',
          marginBottom: '14px',
          borderBottom: `1px solid ${borderColor}`,
        }}
      >
        <div style={{ minWidth: '240px', flex: '1 1 auto' }}>
          <p className="kicker" style={{ marginBottom: '2px', fontSize: '11px' }}>Recruiter Efficiency &amp; ROI</p>
          <h2 style={{ margin: 0, fontSize: '21px', lineHeight: 1.2 }}>Recruiter Performance</h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '12.5px' }}>
            {selectedBu === 'all' ? 'All Business Units' : selectedBu} · {selectedChannelLabel} · Monthly Target: <b>{roiTarget}x ROI</b> · Quarterly Target: <b>{roiTarget}x Avg ROI</b>
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'stretch',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '6px 14px',
              minHeight: '42px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              boxSizing: 'border-box',
            }}
          >
            <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#38bdf8', fontWeight: 700, letterSpacing: '0.03em' }}>
              {viewScope === 'qtd' ? 'QTD Master Offered / Joined' : 'Overall Master Offered / Joined'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
              <RecClickPill
                value={summaryKpis.totalOffered}
                color="#38bdf8"
                title="Click to view all Master Offered candidates for this period"
                onClick={() =>
                  handleOpenRecModal({
                    monthsList: displayedMonths,
                    metricType: 'momOffered',
                    labelPrefix: `${viewScope === 'qtd' ? 'QTD' : 'Overall'} Master Offered`,
                  })
                }
              />
              <span style={{ color: mutedColor, fontWeight: 600 }}>/</span>
              <RecClickPill
                value={summaryKpis.totalJoined}
                color="#10b981"
                title="Click to view all Joined candidates for this period"
                onClick={() =>
                  handleOpenRecModal({
                    monthsList: displayedMonths,
                    metricType: 'momJoined',
                    labelPrefix: `${viewScope === 'qtd' ? 'QTD' : 'Overall'} Master Joined`,
                  })
                }
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '6px 14px',
              minHeight: '42px',
              borderRadius: '8px',
              background: 'rgba(234, 179, 8, 0.1)',
              border: '1px solid rgba(234, 179, 8, 0.35)',
              boxSizing: 'border-box',
            }}
          >
            <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#eab308', fontWeight: 700, letterSpacing: '0.03em' }}>
              ≥ {roiTarget}x Avg ROI Achieved
            </span>
            <strong style={{ fontSize: '15px', color: '#eab308', lineHeight: 1.2, marginTop: '2px' }}>
              {summaryKpis.metTargetCount} / {summaryKpis.totalRecruiters}
            </strong>
          </div>

          <select
            value={channelScope}
            onChange={(e) => setChannelScope(e.target.value)}
            aria-label="Filter Recruiter Performance by Channel"
            style={{
              height: '42px',
              maxWidth: '100%',
              padding: '0 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              color: 'inherit',
              border: '1px solid rgba(56, 189, 248, 0.55)',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
              boxSizing: 'border-box',
            }}
          >
            {REC_CHANNEL_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key} style={{ background: '#0f172a', color: '#fff' }}>
                Channel: {opt.label}
              </option>
            ))}
          </select>

          <select
            value={viewScope}
            onChange={(e) => setViewScope(e.target.value)}
            aria-label="Recruiter performance period"
            style={{
              height: '42px',
              maxWidth: '100%',
              padding: '0 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              color: 'inherit',
              border: '1px solid rgba(234, 179, 8, 0.65)',
              fontWeight: 600,
              fontSize: '12.5px',
              cursor: 'pointer',
              boxSizing: 'border-box',
            }}
          >
            <option value="qtd" style={{ background: '#0f172a', color: '#fff' }}>Current Quarter (QTD · Avg ROI)</option>
            <option value="overall" style={{ background: '#0f172a', color: '#fff' }}>Overall (MoM Matrix · Avg ROI)</option>
          </select>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px',
          alignItems: 'center',
          padding: '7px 12px',
          marginBottom: '12px',
          borderRadius: '8px',
          background: 'rgba(255,255,255,0.025)',
          border: `1px solid ${borderColor}`,
          fontSize: '11.5px',
          color: mutedColor,
        }}
      >
        <strong style={{ color: textColor }}>ROI Channel Weights:</strong>
        <span><b style={{ color: '#10b981' }}>100%</b> Internal (Internal, Careers Page, Campus)</span>
        <span><b style={{ color: '#eab308' }}>20%</b> Employee Referral · Business Reference</span>
        <span><b style={{ color: '#f87171' }}>0%</b> External &amp; Interns</span>
        <span style={{ marginLeft: 'auto' }}>
          Monthly Target: <b style={{ color: textColor }}>{roiTarget}x</b> · Quarterly Avg Target: <b style={{ color: textColor }}>{roiTarget}x Avg</b> · <span style={{ color: '#38bdf8' }}>Click any Offer/Join count for details</span>
        </span>
      </div>

      {groupedRecruiters.length === 0 ? (
        <p className="muted" style={{ textAlign: 'center', padding: '28px 0' }}>
          No recruiters found. Make sure the <b>Recruiters</b> tab is populated and published from the sheet.
        </p>
      ) : (
        <div className="table-scroll" style={{ width: '100%', maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="jobs rec-compact-table" style={{ margin: 0, width: '100%', minWidth: `${Math.max(900, 530 + displayedMonths.length * 125)}px` }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, zIndex: 2, background: '#1e293b' }}>Recruiter Name</th>
                <th className="n">
                  {viewScope === 'qtd' ? 'Qtr Target (×3)' : 'Target (Joinings)'}
                </th>
                {displayedMonths.map((ym) => (
                  <th key={ym} className="n" style={{ minWidth: '118px' }}>
                    {formatYearMonth(ym)}
                    <div style={{ fontSize: '10px', fontWeight: 500, opacity: 0.75 }}>Off / Join · ROI ({roiTarget}x)</div>
                  </th>
                ))}
                <th className="n">
                  {viewScope === 'qtd' ? 'QTD (Off / Join)' : 'Total (Off / Join)'}
                </th>
                <th className="n">Target Attainment</th>
                <th className="n">{viewScope === 'qtd' ? `QTD Avg ROI (${roiTarget}x)` : `Avg ROI (${roiTarget}x)`}</th>
                <th className="n">{roiTarget}x Avg Status</th>
              </tr>
            </thead>
            <tbody>
              {groupedRecruiters.map((group) => {
                let groupTarget = 0;
                let groupOffered = 0;
                let groupJoined = 0;
                let groupRoiSum = 0;
                const groupRecNames = group.items.map((item) => item.name);

                return (
                  <Fragment key={group.key}>
                    <tr
                      style={{
                        background: 'rgba(56, 189, 248, 0.08)',
                      }}
                    >
                      <td
                        style={{
                          position: 'sticky',
                          left: 0,
                          zIndex: 1,
                          background: '#132338',
                          fontWeight: 700,
                          fontSize: '11.5px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: group.color,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {group.label} ({group.items.length})
                      </td>
                      <td colSpan={5 + displayedMonths.length} />
                    </tr>

                    {group.items.map((r) => {
                      const chNode = getRecChannelData(r);
                      const periodStats = viewScope === 'qtd' ? (chNode.qtd || {}) : (chNode.overall || {});
                      const offered = periodStats.offered || 0;
                      const joined = periodStats.joined || 0;
                      const avgRoi = getRecruiterAvgRoi(chNode);
                      const monthlyTarget = Number(r.monthlyTarget ?? r.target ?? 0);
                      const target = getRecruiterPeriodTarget(r);
                      const attainmentPct = target > 0 ? Math.round((joined / target) * 100) : 0;
                      const roiGap = Math.max(0, Math.round((roiTarget - avgRoi) * 10) / 10);

                      groupTarget += target;
                      groupOffered += offered;
                      groupJoined += joined;
                      groupRoiSum += avgRoi;

                      return (
                        <tr key={`${group.key}-${r.name}`}>
                          <td
                            style={{
                              fontWeight: 600,
                              position: 'sticky',
                              left: 0,
                              zIndex: 1,
                              background: '#0f172a',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {r.name}
                          </td>

                          <td className="n" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {target > 0 ? (
                              <span>
                                {fmt(target)}{' '}
                                <span style={{ fontSize: '11px', color: mutedColor, fontWeight: 400 }}>
                                  ({fmt(monthlyTarget)}/mo)
                                </span>
                              </span>
                            ) : '—'}
                          </td>

                          {displayedMonths.map((ym) => {
                            const mStat = (chNode.byMonth && chNode.byMonth[ym]) || { offered: 0, joined: 0, roi: 0 };
                            const mOff = mStat.offered || 0;
                            const mJoin = mStat.joined || 0;
                            const mRoi = Number(mStat.roi) || 0;

                            return (
                              <td key={ym} className="n" style={{ whiteSpace: 'nowrap' }}>
                                {mOff === 0 && mJoin === 0 ? (
                                  <span style={{ color: mutedColor, opacity: 0.4 }}>—</span>
                                ) : (
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <RecClickPill
                                      value={mOff}
                                      color="#38bdf8"
                                      title={`View ${r.name}'s offered candidates in ${formatYearMonth(ym)}`}
                                      onClick={() =>
                                        handleOpenRecModal({
                                          recruiterName: r.name,
                                          monthsList: [ym],
                                          metricType: 'momOffered',
                                          labelPrefix: `${r.name} (${formatYearMonth(ym)})`,
                                        })
                                      }
                                    />
                                    <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                                    <RecClickPill
                                      value={mJoin}
                                      color="#10b981"
                                      title={`View ${r.name}'s joined candidates in ${formatYearMonth(ym)}`}
                                      onClick={() =>
                                        handleOpenRecModal({
                                          recruiterName: r.name,
                                          monthsList: [ym],
                                          metricType: 'momJoined',
                                          labelPrefix: `${r.name} (${formatYearMonth(ym)})`,
                                        })
                                      }
                                    />
                                    <span
                                      style={{
                                        fontSize: '10.5px',
                                        padding: '1px 5px',
                                        borderRadius: '4px',
                                        background: mRoi >= roiTarget ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.07)',
                                        color: mRoi >= roiTarget ? '#10b981' : mutedColor,
                                        fontWeight: 600,
                                        marginLeft: '2px',
                                      }}
                                    >
                                      {mRoi.toFixed(1)}x
                                    </span>
                                  </div>
                                )}
                              </td>
                            );
                          })}

                          <td className="n" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <RecClickPill
                                value={offered}
                                color="#38bdf8"
                                title={`View all ${viewScope === 'qtd' ? 'QTD' : 'Overall'} offered candidates for ${r.name}`}
                                onClick={() =>
                                  handleOpenRecModal({
                                    recruiterName: r.name,
                                    monthsList: displayedMonths,
                                    metricType: 'momOffered',
                                    labelPrefix: `${r.name} (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                                  })
                                }
                              />
                              <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                              <RecClickPill
                                value={joined}
                                color="#10b981"
                                title={`View all ${viewScope === 'qtd' ? 'QTD' : 'Overall'} joined candidates for ${r.name}`}
                                onClick={() =>
                                  handleOpenRecModal({
                                    recruiterName: r.name,
                                    monthsList: displayedMonths,
                                    metricType: 'momJoined',
                                    labelPrefix: `${r.name} (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                                  })
                                }
                              />
                            </div>
                          </td>

                          <td className="n" style={{ whiteSpace: 'nowrap' }}>
                            {target > 0 ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '11.5px', fontWeight: 600 }}>
                                  {fmt(joined)}/{fmt(target)} ({attainmentPct}%)
                                </span>
                                <div style={{ width: '54px', height: '5px', background: 'rgba(148,163,184,0.2)', borderRadius: '3px', overflow: 'hidden' }}>
                                  <div
                                    style={{
                                      width: `${Math.min(100, attainmentPct)}%`,
                                      height: '100%',
                                      background: attainmentPct >= 100 ? '#10b981' : '#38bdf8',
                                      transition: 'width 760ms cubic-bezier(0.22, 1, 0.36, 1)',
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>

                          <td className="n">{renderRoiBadge(avgRoi, roiTarget)}</td>

                          <td className="n" style={{ fontSize: '11.5px', whiteSpace: 'nowrap' }}>
                            {avgRoi >= roiTarget ? (
                              <span style={{ color: '#10b981', fontWeight: 600 }}>✓ Achieved ({avgRoi.toFixed(1)}x)</span>
                            ) : (
                              <span style={{ color: '#eab308', fontWeight: 500 }}>Needs +{roiGap.toFixed(1)}x to {roiTarget}x</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    <tr style={{ fontWeight: 700, background: 'rgba(255,255,255,0.025)' }}>
                      <td
                        style={{
                          position: 'sticky',
                          left: 0,
                          zIndex: 1,
                          background: '#162032',
                        }}
                      >
                        Subtotal · {group.key}
                      </td>
                      <td className="n">{fmt(groupTarget)}</td>
                      {displayedMonths.map((ym) => {
                        let mOffSum = 0;
                        let mJoinSum = 0;
                        group.items.forEach((r) => {
                          const chNode = getRecChannelData(r);
                          const ms = (chNode.byMonth && chNode.byMonth[ym]) || { offered: 0, joined: 0 };
                          mOffSum += ms.offered || 0;
                          mJoinSum += ms.joined || 0;
                        });
                        return (
                          <td key={ym} className="n" style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <RecClickPill
                                value={mOffSum}
                                color="#38bdf8"
                                onClick={() =>
                                  handleOpenRecModal({
                                    recruiterNamesList: groupRecNames,
                                    monthsList: [ym],
                                    metricType: 'momOffered',
                                    labelPrefix: `${group.key} Subtotal (${formatYearMonth(ym)})`,
                                  })
                                }
                              />
                              <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                              <RecClickPill
                                value={mJoinSum}
                                color="#10b981"
                                onClick={() =>
                                  handleOpenRecModal({
                                    recruiterNamesList: groupRecNames,
                                    monthsList: [ym],
                                    metricType: 'momJoined',
                                    labelPrefix: `${group.key} Subtotal (${formatYearMonth(ym)})`,
                                  })
                                }
                              />
                            </div>
                          </td>
                        );
                      })}
                      <td className="n" style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <RecClickPill
                            value={groupOffered}
                            color="#38bdf8"
                            onClick={() =>
                              handleOpenRecModal({
                                recruiterNamesList: groupRecNames,
                                monthsList: displayedMonths,
                                metricType: 'momOffered',
                                labelPrefix: `${group.key} Subtotal (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                              })
                            }
                          />
                          <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                          <RecClickPill
                            value={groupJoined}
                            color="#10b981"
                            onClick={() =>
                              handleOpenRecModal({
                                recruiterNamesList: groupRecNames,
                                monthsList: displayedMonths,
                                metricType: 'momJoined',
                                labelPrefix: `${group.key} Subtotal (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                              })
                            }
                          />
                        </div>
                      </td>
                      <td className="n">
                        {groupTarget > 0 ? `${Math.round((groupJoined / groupTarget) * 100)}%` : '—'}
                      </td>
                      <td className="n">
                        {group.items.length > 0
                          ? renderRoiBadge(Math.round((groupRoiSum / group.items.length) * 10) / 10, roiTarget)
                          : '—'}
                      </td>
                      <td className="n">—</td>
                    </tr>
                  </Fragment>
                );
              })}

              {(summaryKpis.unlistedOffered > 0 || summaryKpis.unlistedJoined > 0) && (
                <tr style={{ fontStyle: 'italic', color: mutedColor, background: 'rgba(234, 179, 8, 0.05)' }}>
                  <td
                    style={{
                      position: 'sticky',
                      left: 0,
                      zIndex: 1,
                      background: '#171c28',
                      fontWeight: 600,
                    }}
                  >
                    Former / Unlisted Recruiters
                  </td>
                  <td className="n">—</td>
                  {displayedMonths.map((ym) => {
                    const uStat = (activeSheetTotals.unlistedByMonth && activeSheetTotals.unlistedByMonth[ym]) || { offered: 0, joined: 0 };
                    return (
                      <td key={ym} className="n" style={{ whiteSpace: 'nowrap' }}>
                        {uStat.offered === 0 && uStat.joined === 0 ? (
                          '—'
                        ) : (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <RecClickPill
                              value={uStat.offered}
                              color="#38bdf8"
                              onClick={() =>
                                handleOpenRecModal({
                                  unlistedOnly: true,
                                  monthsList: [ym],
                                  metricType: 'momOffered',
                                  labelPrefix: `Former / Unlisted Recruiters (${formatYearMonth(ym)})`,
                                })
                              }
                            />
                            <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                            <RecClickPill
                              value={uStat.joined}
                              color="#10b981"
                              onClick={() =>
                                handleOpenRecModal({
                                  unlistedOnly: true,
                                  monthsList: [ym],
                                  metricType: 'momJoined',
                                  labelPrefix: `Former / Unlisted Recruiters (${formatYearMonth(ym)})`,
                                })
                              }
                            />
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="n" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <RecClickPill
                        value={summaryKpis.unlistedOffered}
                        color="#38bdf8"
                        onClick={() =>
                          handleOpenRecModal({
                            unlistedOnly: true,
                            monthsList: displayedMonths,
                            metricType: 'momOffered',
                            labelPrefix: `Former / Unlisted Recruiters (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                          })
                        }
                      />
                      <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                      <RecClickPill
                        value={summaryKpis.unlistedJoined}
                        color="#10b981"
                        onClick={() =>
                          handleOpenRecModal({
                            unlistedOnly: true,
                            monthsList: displayedMonths,
                            metricType: 'momJoined',
                            labelPrefix: `Former / Unlisted Recruiters (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                          })
                        }
                      />
                    </div>
                  </td>
                  <td className="n">—</td>
                  <td className="n">—</td>
                  <td className="n">—</td>
                </tr>
              )}
            </tbody>

            <tfoot>
              <tr style={{ fontWeight: 800, background: 'rgba(16, 185, 129, 0.12)' }}>
                <td
                  style={{
                    position: 'sticky',
                    left: 0,
                    zIndex: 1,
                    background: '#0f292a',
                  }}
                >
                  Total (Direct from Master Offered)
                </td>
                <td className="n">{fmt(summaryKpis.totalTarget)}</td>
                {displayedMonths.map((ym) => {
                  const dMonth = (activeSheetTotals.byMonth && activeSheetTotals.byMonth[ym]) || { offered: 0, joined: 0 };
                  return (
                    <td key={ym} className="n" style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <RecClickPill
                          value={dMonth.offered}
                          color="#38bdf8"
                          onClick={() =>
                            handleOpenRecModal({
                              monthsList: [ym],
                              metricType: 'momOffered',
                              labelPrefix: `Master Offered Total (${formatYearMonth(ym)})`,
                            })
                          }
                        />
                        <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                        <RecClickPill
                          value={dMonth.joined}
                          color="#10b981"
                          onClick={() =>
                            handleOpenRecModal({
                              monthsList: [ym],
                              metricType: 'momJoined',
                              labelPrefix: `Master Joined Total (${formatYearMonth(ym)})`,
                            })
                          }
                        />
                      </div>
                    </td>
                  );
                })}
                <td className="n" style={{ whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <RecClickPill
                      value={summaryKpis.totalOffered}
                      color="#38bdf8"
                      onClick={() =>
                        handleOpenRecModal({
                          monthsList: displayedMonths,
                          metricType: 'momOffered',
                          labelPrefix: `Master Offered Total (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                        })
                      }
                    />
                    <span style={{ color: mutedColor, fontSize: '11px' }}>/</span>
                    <RecClickPill
                      value={summaryKpis.totalJoined}
                      color="#10b981"
                      onClick={() =>
                        handleOpenRecModal({
                          monthsList: displayedMonths,
                          metricType: 'momJoined',
                          labelPrefix: `Master Joined Total (${viewScope === 'qtd' ? 'QTD' : 'Overall'})`,
                        })
                      }
                    />
                  </div>
                </td>
                <td className="n">
                  {summaryKpis.totalTarget > 0
                    ? `${Math.round((summaryKpis.totalJoined / summaryKpis.totalTarget) * 100)}%`
                    : '—'}
                </td>
                <td className="n">—</td>
                <td className="n">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------- Compliance & SLA Tracker Section ---------- */

const COMP_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COMP_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatCompDateWithDay(isoDate) {
  if (!isoDate || isoDate.length < 10) return isoDate || '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${String(d).padStart(2, '0')} ${COMP_MONTHS[m - 1]}, ${COMP_DAYS[dt.getUTCDay()]}`;
}

function formatCompDateShort(isoDate) {
  if (!isoDate || isoDate.length < 10) return isoDate || '—';
  const [, m, d] = isoDate.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${COMP_MONTHS[m - 1]}`;
}

function formatCompMonthLabel(ym) {
  if (!ym || ym.length < 7) return ym || '—';
  const [yr, mo] = ym.split('-');
  return `${COMP_MONTHS[Math.max(0, Math.min(11, Number(mo) - 1))]}-${yr.slice(-2)}`;
}

function getCompWeekStart(isoDate) {
  if (!isoDate || isoDate.length < 10) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMon);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function getCompWeekEnd(weekStartIso) {
  if (!weekStartIso || weekStartIso.length < 10) return '';
  const [y, m, d] = weekStartIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 6);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function formatCompWeekLabel(weekStartIso) {
  if (!weekStartIso) return '—';
  const weekEndIso = getCompWeekEnd(weekStartIso);
  return `${formatCompDateShort(weekStartIso)} – ${formatCompDateShort(weekEndIso)}`;
}

function normComplianceFreq(raw) {
  const f = String(raw || '').trim().toLowerCase();
  if (f === 'daily') return 'daily';
  if (f === 'weekly') return 'weekly';
  if (f === 'monthly') return 'monthly';
  return 'ongoing';
}

function getComplianceStatusStyle(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s.includes('track') || s.includes('done') || s.includes('complete')) {
    return {
      color: '#34d399',
      bg: 'rgba(16, 185, 129, 0.16)',
      border: 'rgba(16, 185, 129, 0.4)',
    };
  }
  if (s.includes('partial') || s.includes('progress')) {
    return {
      color: '#fbbf24',
      bg: 'rgba(245, 158, 11, 0.16)',
      border: 'rgba(245, 158, 11, 0.42)',
    };
  }
  return {
    color: '#f87171',
    bg: 'rgba(239, 68, 68, 0.16)',
    border: 'rgba(239, 68, 68, 0.42)',
  };
}

function evaluatePeriodLogs(logs, mode, activeDate, activeWeekStart, activeMonth) {
  const safeLogs = logs && typeof logs === 'object' ? logs : {};
  const allKeys = Object.keys(safeLogs).sort();

  if (mode === 'daily') {
    const entry = safeLogs[activeDate];
    const checked = Boolean(entry?.checked);
    const remark = entry?.remark || '';
    return {
      checked,
      doneDates: checked ? [formatCompDateShort(activeDate)] : [],
      scheduledDates: entry ? [formatCompDateShort(activeDate)] : [],
      remark: remark || '—',
    };
  }

  let matchedKeys = [];
  if (mode === 'weekly' && activeWeekStart) {
    const weekEnd = getCompWeekEnd(activeWeekStart);
    matchedKeys = allKeys.filter((k) => k >= activeWeekStart && k <= weekEnd);
  } else if (mode === 'monthly' && activeMonth) {
    matchedKeys = allKeys.filter((k) => k.startsWith(activeMonth));
  }

  const checkedKeys = matchedKeys.filter((k) => Boolean(safeLogs[k]?.checked));
  const remarkEntries = matchedKeys
    .filter((k) => Boolean(safeLogs[k]?.remark))
    .map((k) => ({ date: k, remark: safeLogs[k].remark }));

  let remarkText = '—';
  if (remarkEntries.length === 1) {
    remarkText = remarkEntries[0].remark;
  } else if (remarkEntries.length > 1) {
    remarkText = remarkEntries
      .map((r) => `${formatCompDateShort(r.date)}: ${r.remark}`)
      .join(' | ');
  }

  return {
    checked: checkedKeys.length > 0,
    doneDates: checkedKeys.map(formatCompDateShort),
    scheduledDates: matchedKeys.map(formatCompDateShort),
    remark: remarkText,
  };
}

function ComplianceSection({ compliance = [] }) {
  const [freqTab, setFreqTab] = useState('all'); // 'all' | 'daily' | 'weekly' | 'monthly' | 'ongoing'

  const todayIso = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  // Collect every unique date key from the compliance grid
  const availableDatesAsc = useMemo(() => {
    const set = new Set();
    (compliance || []).forEach((item) => {
      Object.keys(item.logs || {}).forEach((k) => set.add(k));
    });
    return Array.from(set).sort();
  }, [compliance]);

  const availableDatesDesc = useMemo(() => [...availableDatesAsc].reverse(), [availableDatesAsc]);

  // Default to today if present, else latest date <= today, else first available
  const defaultDate = useMemo(() => {
    if (availableDatesAsc.length === 0) return todayIso;
    if (availableDatesAsc.includes(todayIso)) return todayIso;
    const pastOrToday = availableDatesAsc.filter((d) => d <= todayIso);
    return pastOrToday.length > 0 ? pastOrToday[pastOrToday.length - 1] : availableDatesAsc[0];
  }, [availableDatesAsc, todayIso]);

  const availableWeeks = useMemo(() => {
    const set = new Set(availableDatesAsc.map(getCompWeekStart).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [availableDatesAsc]);

  const availableMonths = useMemo(() => {
    const set = new Set(availableDatesAsc.map((d) => d.slice(0, 7)).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [availableDatesAsc]);

  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [selectedWeek, setSelectedWeek] = useState(() => getCompWeekStart(defaultDate));
  const [selectedMonth, setSelectedMonth] = useState(() => (defaultDate ? defaultDate.slice(0, 7) : ''));

  const activeDate = availableDatesDesc.includes(selectedDate) ? selectedDate : defaultDate;
  const activeWeek = availableWeeks.includes(selectedWeek) ? selectedWeek : (availableWeeks[0] || getCompWeekStart(defaultDate));
  const activeMonth = availableMonths.includes(selectedMonth) ? selectedMonth : (availableMonths[0] || defaultDate.slice(0, 7));

  // Recent dates for the Daily tick strip (up to 7 dates centered/ending near activeDate)
  const dailyStripDates = useMemo(() => {
    if (availableDatesAsc.length <= 7) return availableDatesAsc;
    const idx = availableDatesAsc.indexOf(activeDate);
    const end = idx === -1 ? availableDatesAsc.length : Math.min(availableDatesAsc.length, Math.max(7, idx + 2));
    return availableDatesAsc.slice(Math.max(0, end - 7), end);
  }, [availableDatesAsc, activeDate]);

  const countsByFreq = useMemo(() => {
    const counts = { all: compliance.length, daily: 0, weekly: 0, monthly: 0, ongoing: 0 };
    compliance.forEach((c) => {
      counts[normComplianceFreq(c.frequency)]++;
    });
    return counts;
  }, [compliance]);

  const filteredItems = useMemo(() => {
    if (freqTab === 'all') return compliance;
    return compliance.filter((c) => normComplianceFreq(c.frequency) === freqTab);
  }, [compliance, freqTab]);

  // Compliance Status summary (Col C only — independent of checkboxes)
  const statusCounts = useMemo(() => {
    let onTrack = 0;
    let partial = 0;
    let pending = 0;
    filteredItems.forEach((item) => {
      const s = String(item.complianceStatus || '').toLowerCase();
      if (s.includes('track')) onTrack++;
      else if (s.includes('partial')) partial++;
      else pending++;
    });
    return { total: filteredItems.length, onTrack, partial, pending };
  }, [filteredItems]);

  // Checkbox completion count for Daily / Weekly / Monthly sub-tabs
  const tickSummary = useMemo(() => {
    if (freqTab !== 'daily' && freqTab !== 'weekly' && freqTab !== 'monthly') return null;
    let done = 0;
    filteredItems.forEach((item) => {
      const res = evaluatePeriodLogs(item.logs, freqTab, activeDate, activeWeek, activeMonth);
      if (res.checked) done++;
    });
    return { done, total: filteredItems.length };
  }, [filteredItems, freqTab, activeDate, activeWeek, activeMonth]);

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const subBg = 'rgba(15, 23, 42, 0.16)';
  const borderColor = 'rgba(255, 255, 255, 0.1)';
  const rowBorder = '1px solid rgba(255, 255, 255, 0.06)';
  const textColor = '#f1f5f9';
  const mutedColor = '#94a3b8';
  const headerBg = 'rgba(30, 41, 59, 0.78)';
  const optionStyle = { background: '#0f172a', color: '#f8fafc' };

  const selectStyle = {
    height: '36px',
    padding: '0 10px',
    borderRadius: '8px',
    border: '1px solid rgba(56, 189, 248, 0.45)',
    background: 'rgba(255, 255, 255, 0.06)',
    color: textColor,
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: 'pointer',
  };

  const renderCheckPill = (checked, subText) => (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '3px 10px',
          borderRadius: '999px',
          fontSize: '11.5px',
          fontWeight: 700,
          background: checked
            ? 'rgba(16, 185, 129, 0.18)'
            : 'rgba(148, 163, 184, 0.12)',
          border: checked
            ? '1px solid rgba(16, 185, 129, 0.5)'
            : `1px solid ${borderColor}`,
          color: checked
            ? '#34d399'
            : mutedColor,
          whiteSpace: 'nowrap',
        }}
      >
        {checked ? '✓ Done' : '☐ Pending'}
      </span>
      {subText ? (
        <span style={{ fontSize: '11px', color: mutedColor, whiteSpace: 'nowrap' }}>{subText}</span>
      ) : null}
    </div>
  );

  return (
    <section
      className="panel"
      style={{
        marginTop: '20px',
        padding: '22px',
        borderRadius: '14px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {/* Header & Period Selectors */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          marginBottom: '16px',
        }}
      >
        <div>
          <p className="kicker" style={{ marginBottom: '3px' }}>
            TA Governance &amp; Cadence Tracker
          </p>
          <h2 style={{ margin: 0, fontSize: '21px', letterSpacing: '-0.02em' }}>
            Process Compliance &amp; SLA Tracker
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '12.5px' }}>
            Compliance Status (Col C) is tracked independently from Daily / Weekly / Monthly tick check-ins.
          </p>
        </div>

        {/* Dynamic Period Controls */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          {(freqTab === 'daily' || freqTab === 'all') && availableDatesDesc.length > 0 && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: mutedColor }}>
              Daily Date
              <select
                value={activeDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={selectStyle}
              >
                {availableDatesDesc.map((d) => (
                  <option key={d} value={d} style={optionStyle}>
                    {formatCompDateWithDay(d)}
                  </option>
                ))}
              </select>
            </label>
          )}

          {(freqTab === 'weekly' || freqTab === 'all') && availableWeeks.length > 0 && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: mutedColor }}>
              Week
              <select
                value={activeWeek}
                onChange={(e) => setSelectedWeek(e.target.value)}
                style={selectStyle}
              >
                {availableWeeks.map((w) => (
                  <option key={w} value={w} style={optionStyle}>
                    {formatCompWeekLabel(w)}
                  </option>
                ))}
              </select>
            </label>
          )}

          {(freqTab === 'monthly' || freqTab === 'all') && availableMonths.length > 0 && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: mutedColor }}>
              Month
              <select
                value={activeMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={selectStyle}
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m} style={optionStyle}>
                    {formatCompMonthLabel(m)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Frequency Sub-Tabs + Status Pills */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            gap: '4px',
            padding: '4px',
            borderRadius: '10px',
            background: subBg,
            border: `1px solid ${borderColor}`,
          }}
        >
          {[
            { key: 'all', label: 'All' },
            { key: 'daily', label: 'Daily' },
            { key: 'weekly', label: 'Weekly' },
            { key: 'monthly', label: 'Monthly' },
            { key: 'ongoing', label: 'Ongoing' },
          ].map((tab) => {
            const isActive = freqTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFreqTab(tab.key)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 13px',
                  borderRadius: '7px',
                  border: 'none',
                  background: isActive ? '#059669' : 'transparent',
                  color: isActive ? '#ffffff' : mutedColor,
                  fontWeight: 700,
                  fontSize: '12.5px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    background: isActive ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)',
                    color: isActive ? '#ffffff' : textColor,
                  }}
                >
                  {countsByFreq[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Summary Badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700 }}>
          {tickSummary && (
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                color: '#38bdf8',
              }}
            >
              Ticked: {tickSummary.done}/{tickSummary.total}
            </span>
          )}
          <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.12)', color: '#34d399' }}>
            On Track: {statusCounts.onTrack}
          </span>
          <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'rgba(245, 158, 11, 0.14)', color: '#fbbf24' }}>
            Partial: {statusCounts.partial}
          </span>
          <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'rgba(239, 68, 68, 0.12)', color: '#f87171' }}>
            Pending: {statusCounts.pending}
          </span>
        </div>
      </div>

      {/* Main Compliance Table */}
      <div
        data-motion="reveal"
        style={{
          borderRadius: '12px',
          background: subBg,
          border: `1px solid ${borderColor}`,
          overflow: 'hidden',
        }}
      >
        <div className="table-scroll" style={{ overflowX: 'auto' }}>
          <table className="comp-table" style={{ width: '100%', minWidth: '780px', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: headerBg }}>
                <th style={{ textAlign: 'left', padding: '11px 16px', fontSize: '11px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                  Process Area
                </th>
                {freqTab === 'all' && (
                  <th style={{ textAlign: 'center', padding: '11px 12px', fontSize: '11px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                    Frequency
                  </th>
                )}
                <th style={{ textAlign: 'center', padding: '11px 12px', fontSize: '11px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                  Compliance Status
                </th>
                <th style={{ textAlign: 'center', padding: '11px 12px', fontSize: '11px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                  {freqTab === 'daily'
                    ? `Check (${formatCompDateShort(activeDate)})`
                    : freqTab === 'weekly'
                    ? `Weekly Tick (${formatCompWeekLabel(activeWeek)})`
                    : freqTab === 'monthly'
                    ? `Monthly Tick (${formatCompMonthLabel(activeMonth)})`
                    : freqTab === 'ongoing'
                    ? 'Last Updated'
                    : 'Period Tick / Last Updated'}
                </th>
                {freqTab === 'daily' && dailyStripDates.length > 0 && (
                  <th style={{ textAlign: 'center', padding: '11px 12px', fontSize: '11px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                    Daily Log Strip
                  </th>
                )}
                <th style={{ textAlign: 'left', padding: '11px 16px', fontSize: '11px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                  Remarks / Updates
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: mutedColor }}>
                    No compliance rows found for this frequency. Run <b>TA Dashboard &gt; Publish now</b> in Google Sheets to sync.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const fKey = normComplianceFreq(item.frequency);
                  const stStyle = getComplianceStatusStyle(item.complianceStatus);
                  const evalMode = freqTab === 'all' ? fKey : freqTab;
                  const periodResult = evalMode !== 'ongoing'
                    ? evaluatePeriodLogs(item.logs, evalMode, activeDate, activeWeek, activeMonth)
                    : null;

                  const subLabel =
                    evalMode === 'weekly' || evalMode === 'monthly'
                      ? periodResult.checked
                        ? periodResult.doneDates.join(', ')
                        : periodResult.scheduledDates.length > 0
                        ? `Due ${periodResult.scheduledDates.join(', ')}`
                        : ''
                      : '';

                  const displayRemarks =
                    evalMode === 'ongoing' ? (item.remarks || '—') : (periodResult?.remark || '—');

                  return (
                    <tr key={`${item.processArea}-${idx}`}>
                      {/* Process Area (with clickable link if present) */}
                      <td style={{ padding: '11px 16px', borderBottom: rowBorder, fontWeight: 600 }}>
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#38bdf8', textDecoration: 'underline' }}
                          >
                            {item.processArea}
                          </a>
                        ) : (
                          item.processArea
                        )}
                      </td>

                      {/* Frequency Pill (All tab only) */}
                      {freqTab === 'all' && (
                        <td style={{ textAlign: 'center', padding: '11px 12px', borderBottom: rowBorder }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              background: 'rgba(255,255,255,0.08)',
                              color: textColor,
                            }}
                          >
                            {item.frequency}
                          </span>
                        </td>
                      )}

                      {/* Compliance Status (Col C — Independent) */}
                      <td style={{ textAlign: 'center', padding: '11px 12px', borderBottom: rowBorder }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            background: stStyle.bg,
                            border: `1px solid ${stStyle.border}`,
                            color: stStyle.color,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.complianceStatus}
                        </span>
                      </td>

                      {/* Period Tick or Last Updated (Col D for Ongoing) */}
                      <td style={{ textAlign: 'center', padding: '11px 12px', borderBottom: rowBorder }}>
                        {evalMode === 'ongoing' ? (
                          <span className="mono" style={{ fontSize: '12.5px', color: mutedColor, whiteSpace: 'nowrap' }}>
                            {item.lastUpdated || '—'}
                          </span>
                        ) : (
                          renderCheckPill(periodResult.checked, subLabel)
                        )}
                      </td>

                      {/* Clickable Daily Strip (Daily tab only) */}
                      {freqTab === 'daily' && dailyStripDates.length > 0 && (
                        <td style={{ textAlign: 'center', padding: '10px 12px', borderBottom: rowBorder }}>
                          <div style={{ display: 'inline-flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            {dailyStripDates.map((dIso) => {
                              const dEntry = item.logs?.[dIso];
                              const isTicked = Boolean(dEntry?.checked);
                              const isSelected = dIso === activeDate;
                              return (
                                <button
                                  key={dIso}
                                  type="button"
                                  title={`${formatCompDateWithDay(dIso)}: ${isTicked ? 'Done' : 'Pending'}${dEntry?.remark ? ` — ${dEntry.remark}` : ''}`}
                                  onClick={() => setSelectedDate(dIso)}
                                  style={{
                                    padding: '3px 7px',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    border: isSelected
                                      ? '1.5px solid #38bdf8'
                                      : isTicked
                                      ? '1px solid rgba(16, 185, 129, 0.45)'
                                      : `1px solid ${borderColor}`,
                                    background: isTicked
                                      ? 'rgba(16, 185, 129, 0.18)'
                                      : 'transparent',
                                    color: isTicked
                                      ? '#34d399'
                                      : mutedColor,
                                  }}
                                >
                                  {formatCompDateShort(dIso)} {isTicked ? '✓' : '☐'}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      )}

                      {/* Remarks */}
                      <td style={{ padding: '11px 16px', borderBottom: rowBorder, color: displayRemarks === '—' ? mutedColor : textColor, lineHeight: 1.45 }}>
                        {displayRemarks}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
/* ---------- Daily Recruitment Snapshot Section ---------- */

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthLabel(ym) {
  if (!ym || ym.length < 7) return ym || '';
  const [yr, mo] = ym.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mo) - 1));
  return `${MONTH_SHORT_NAMES[mIdx]}-${yr.slice(-2)}`;
}

function formatReadableIsoDate(isoDate) {
  if (!isoDate || isoDate === '—') return '—';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate))) return String(isoDate);
  const [y, m, d] = isoDate.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${Number(d)} ${MONTH_SHORT_NAMES[mIdx]} ${y}`;
}

function getPreviousIsoDate(isoDate) {
  if (!isoDate || isoDate.length < 10) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getDailyTargetStatus(actual, target) {
  const ratio = target > 0 ? actual / target : 0;
  if (ratio >= 0.95) {
    return {
      label: 'On track',
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.14)',
      border: 'rgba(16, 185, 129, 0.45)',
    };
  }
  if (ratio >= 0.8) {
    return {
      label: 'Slightly Behind',
      color: '#eab308',
      bg: 'rgba(234, 179, 8, 0.14)',
      border: 'rgba(234, 179, 8, 0.45)',
    };
  }
  return {
    label: 'Behind target',
    color: '#f87171',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.45)',
  };
}

function getOfferApprovalPillStyle(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s.includes('approv')) {
    return {
      color: '#34d399',
      bg: 'rgba(16, 185, 129, 0.18)',
      border: 'rgba(16, 185, 129, 0.45)',
    };
  }
  if (s.includes('reject') || s.includes('hold') || s.includes('decline') || s.includes('drop')) {
    return {
      color: '#f87171',
      bg: 'rgba(239, 68, 68, 0.16)',
      border: 'rgba(239, 68, 68, 0.42)',
    };
  }
  return {
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(245, 158, 11, 0.45)',
  };
}

function DailyReportSection({ dailyReport }) {
  const [subView, setSubView] = useState('snapshot'); // 'snapshot' | 'offers'
  const [offerScope, setOfferScope] = useState('day'); // 'day' | 'month'
  const [offerSearch, setOfferSearch] = useState('');
  const [screenshotMode, setScreenshotMode] = useState(false);
  const [mtdModal, setMtdModal] = useState(null);
  const [mtdSearch, setMtdSearch] = useState('');

  const allDates = useMemo(() => {
    const list = Array.isArray(dailyReport?.availableDates) ? dailyReport.availableDates : [];
    if (list.length > 0) return list;
    const now = new Date();
    const fallback = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return [fallback];
  }, [dailyReport]);

  const defaultDate = dailyReport?.today && allDates.includes(dailyReport.today) ? dailyReport.today : allDates[0];
  const [selectedMonth, setSelectedMonth] = useState(() => (defaultDate ? defaultDate.slice(0, 7) : ''));
  const [selectedDate, setSelectedDate] = useState(() => defaultDate || '');

  const availableMonths = useMemo(() => {
    const set = new Set(allDates.map((d) => d.slice(0, 7)));
    return Array.from(set).sort().reverse();
  }, [allDates]);

  const activeMonth = availableMonths.includes(selectedMonth) ? selectedMonth : availableMonths[0] || '';

  const datesInActiveMonth = useMemo(() => {
    const matching = allDates.filter((d) => d.startsWith(activeMonth));
    if (matching.length > 0) return matching;
    if (!activeMonth) return allDates;
    const [y, m] = activeMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const full = [];
    for (let day = daysInMonth; day >= 1; day--) {
      full.push(`${activeMonth}-${String(day).padStart(2, '0')}`);
    }
    return full;
  }, [allDates, activeMonth]);

  const activeDate = datesInActiveMonth.includes(selectedDate) ? selectedDate : datesInActiveMonth[0] || '';
  const yesterdayDate = useMemo(() => getPreviousIsoDate(activeDate), [activeDate]);

  const todayStats = dailyReport?.byDate?.[activeDate] || {};
  const yesterdayStats = dailyReport?.byDate?.[yesterdayDate] || {};
  const monthStats = dailyReport?.byMonth?.[activeMonth] || {};
  const monthJoinedCandidates = useMemo(
    () => (Array.isArray(monthStats.joinedCandidates) ? monthStats.joinedCandidates : []),
    [monthStats]
  );

  // Offer Approved Today rows filtered by Offer Shared Date (Col F)
  const approvedOfferRows = useMemo(() => {
    const dayList = Array.isArray(todayStats.approvedOffers) ? todayStats.approvedOffers : [];
    const monthList = Array.isArray(monthStats.approvedOffers) ? monthStats.approvedOffers : [];
    const base = offerScope === 'month' ? monthList : dayList;
    const q = offerSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((row) =>
      [
        row.businessUnit,
        row.department,
        row.jobName,
        row.candidateName,
        row.candidateStatus,
        row.channel,
        row.approvalStatus,
        row.approvedBy,
      ].some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [todayStats, monthStats, offerScope, offerSearch]);

  const offerSummary = useMemo(() => {
    let approved = 0;
    let pending = 0;
    approvedOfferRows.forEach((r) => {
      if (String(r.approvalStatus || '').toLowerCase().includes('approv')) approved++;
      else pending++;
    });
    return { total: approvedOfferRows.length, approved, pending };
  }, [approvedOfferRows]);

  // Table 1: Daily Target vs. Actual Summary
  const targetRows = useMemo(() => {
    const defs = [
      { metric: 'Resumes Received', target: 120, actual: Number(todayStats.resumesReceived || 0) },
      { metric: 'Interviews Conducted', target: 40, actual: Number(todayStats.interviewsConducted || 0) },
      { metric: 'Closures', target: 5, actual: Number(todayStats.closures || 0) },
    ];
    return defs.map((d) => ({
      ...d,
      statusMeta: getDailyTargetStatus(d.actual, d.target),
    }));
  }, [todayStats]);

  // Table 2: Stage Pipeline & Movement vs Yesterday
  const stageRows = useMemo(() => {
    const stages = [
      { stage: 'In Process', today: Number(todayStats.inProcess || 0), yesterday: Number(yesterdayStats.inProcess || 0) },
      { stage: 'Interview Round 1', today: Number(todayStats.round1 || 0), yesterday: Number(yesterdayStats.round1 || 0) },
      { stage: 'Interview Round 2', today: Number(todayStats.round2 || 0), yesterday: Number(yesterdayStats.round2 || 0) },
      { stage: 'Offers Released', today: Number(todayStats.offersReleased || 0), yesterday: Number(yesterdayStats.offersReleased || 0) },
      { stage: 'Joined', today: Number(todayStats.joined || 0), yesterday: Number(yesterdayStats.joined || 0) },
    ];
    return stages.map((s) => {
      const diff = s.today - s.yesterday;
      return {
        ...s,
        delta: diff > 0 ? diff : 0,
        movementLabel: diff > 0 ? `+${diff}` : 'No Changes',
      };
    });
  }, [todayStats, yesterdayStats]);

  // Table 3: Recruiter Activity & MTD Closures
  const recruiterTable = useMemo(() => {
    const baseRecruiters = Array.isArray(dailyReport?.recruiters) ? dailyReport.recruiters : [];
    const cvsMap = todayStats.recruiterCvsShared || {};
    const intMap = todayStats.recruiterInterviewsScheduled || {};
    const mtdMap = monthStats.recruiterClosuresMtd || {};

    const rows = baseRecruiters.map((r) => {
      const k = r.key || norm(r.name).replace(/\s*\([^)]*\)\s*$/g, '').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
      return {
        name: r.name,
        key: k,
        positionsAssigned: Number(r.positionsAssigned || 0),
        cvsShared: Number(cvsMap[k] || 0),
        interviewsScheduled: Number(intMap[k] || 0),
        closuresMtd: Number(mtdMap[k] || 0),
      };
    });

    const byDateMap = dailyReport?.byDate || {};
    const wholeMonthJoinings = activeMonth
      ? Object.keys(byDateMap).reduce((sum, dateKey) => {
          if (dateKey.startsWith(activeMonth)) {
            return sum + Number(byDateMap[dateKey]?.joined || 0);
          }
          return sum;
        }, 0)
      : 0;

    const totals = rows.reduce(
      (acc, r) => ({
        positionsAssigned: acc.positionsAssigned + r.positionsAssigned,
        cvsShared: acc.cvsShared + r.cvsShared,
        interviewsScheduled: acc.interviewsScheduled + r.interviewsScheduled,
        closuresMtd: wholeMonthJoinings,
      }),
      { positionsAssigned: 0, cvsShared: 0, interviewsScheduled: 0, closuresMtd: wholeMonthJoinings }
    );

    return { rows, totals };
  }, [dailyReport, todayStats, monthStats, activeMonth]);

  const openMtdCandidatesModal = (recruiterRow) => {
    setMtdSearch('');
    if (!recruiterRow) {
      setMtdModal({
        title: `Closures (MTD) — All Recruiters (${formatMonthLabel(activeMonth)})`,
        subtitle: `${recruiterTable.totals.closuresMtd} total joinings in ${formatMonthLabel(activeMonth)}`,
        candidates: monthJoinedCandidates,
      });
      return;
    }
    const matching = monthJoinedCandidates.filter((c) => c.recruiterKey === recruiterRow.key);
    setMtdModal({
      title: `Closures (MTD) — ${recruiterRow.name}`,
      subtitle: `${recruiterRow.closuresMtd} joining${recruiterRow.closuresMtd === 1 ? '' : 's'} in ${formatMonthLabel(activeMonth)}`,
      candidates: matching,
    });
  };

  const filteredModalCandidates = useMemo(() => {
    if (!mtdModal) return [];
    const q = mtdSearch.trim().toLowerCase();
    const list = mtdModal.candidates || [];
    if (!q) return list;
    return list.filter((c) =>
      [c.name, c.role, c.businessUnit, c.department, c.recruiter, c.channel, c.source, c.joiningDate]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [mtdModal, mtdSearch]);

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const subCardBg = 'rgba(15, 23, 42, 0.16)';
  const borderColor = 'rgba(255, 255, 255, 0.1)';
  const rowBorder = '1px solid rgba(255, 255, 255, 0.06)';
  const textColor = '#f1f5f9';
  const mutedColor = '#94a3b8';
  const headerBg = 'rgba(30, 41, 59, 0.78)';
  const optionStyle = { background: '#0f172a', color: '#f8fafc' };

  const cellPad = screenshotMode ? '4px 8px' : '6px 11px';
  const thPad = screenshotMode ? '6px 8px' : '8px 11px';
  const tableFont = screenshotMode ? '11.5px' : '12.5px';

  const renderMtdPill = (count, onClick, isTotal = false) => {
    if (!count || count <= 0) {
      return <span className="mono" style={{ color: mutedColor, fontWeight: 600 }}>0</span>;
    }
    return (
      <button
        type="button"
        onClick={onClick}
        title="Click to view joined candidate details"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: screenshotMode ? '1px 8px' : '2px 10px',
          borderRadius: '999px',
          fontSize: screenshotMode ? '11px' : '12px',
          fontWeight: 800,
          cursor: 'pointer',
          background: isTotal
            ? 'rgba(16, 185, 129, 0.22)'
            : 'rgba(56, 189, 248, 0.16)',
          border: isTotal
            ? '1px solid rgba(16, 185, 129, 0.55)'
            : '1px solid rgba(56, 189, 248, 0.45)',
          color: isTotal
            ? '#34d399'
            : '#38bdf8',
          lineHeight: 1.3,
        }}
      >
        <span className="mono">{count}</span>
        {!screenshotMode && <span style={{ fontSize: '10px', opacity: 0.85 }}>↗</span>}
      </button>
    );
  };

  const useTwoColRecruiters = screenshotMode && recruiterTable.rows.length > 6;
  const splitIdx = Math.ceil(recruiterTable.rows.length / 2);
  const recruiterHalves = useTwoColRecruiters
    ? [recruiterTable.rows.slice(0, splitIdx), recruiterTable.rows.slice(splitIdx)]
    : [recruiterTable.rows];

  const dayOffersCount = Array.isArray(todayStats.approvedOffers) ? todayStats.approvedOffers.length : 0;

  return (
    <section
      className="panel"
      data-screenshot-mode={screenshotMode ? 'true' : undefined}
      style={{
        marginTop: screenshotMode ? '10px' : '16px',
        padding: screenshotMode ? '12px 14px' : '16px 18px',
        borderRadius: '14px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {/* Compact Single-Row Header & Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: screenshotMode ? '10px' : '14px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '10px' }}>
          <h2 style={{ margin: 0, fontSize: screenshotMode ? '17px' : '19px', letterSpacing: '-0.02em' }}>
            {subView === 'offers' ? 'Offer Released Today' : 'Daily Recruitment Snapshot'}
          </h2>
          <span className="muted" style={{ fontSize: '12px' }}>
            {subView === 'offers' ? (
              <>
                {offerScope === 'month' ? (
                  <>Month: <b>{formatMonthLabel(activeMonth)}</b></>
                ) : (
                  <>Offer Shared Date: <b>{formatReadableIsoDate(activeDate)}</b></>
                )}
                {' · '}Total: <b>{offerSummary.total}</b> · Approved: <b>{offerSummary.approved}</b>
              </>
            ) : (
              <>
                <b>{formatReadableIsoDate(activeDate)}</b> · vs {formatReadableIsoDate(yesterdayDate)} · MTD: <b>{formatMonthLabel(activeMonth)}</b>
              </>
            )}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          {/* Inline Sub-View Pills */}
          {!screenshotMode && (
            <div
              style={{
                display: 'inline-flex',
                gap: '3px',
                padding: '3px',
                borderRadius: '8px',
                background: subCardBg,
                border: `1px solid ${borderColor}`,
              }}
            >
              <button
                type="button"
                onClick={() => setSubView('snapshot')}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: subView === 'snapshot' ? '#38bdf8' : 'transparent',
                  color: subView === 'snapshot' ? '#0f172a' : mutedColor,
                  fontWeight: 700,
                  fontSize: '11.5px',
                  cursor: 'pointer',
                }}
              >
                Snapshot
              </button>
              <button
                type="button"
                onClick={() => setSubView('offers')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: subView === 'offers' ? '#38bdf8' : 'transparent',
                  color: subView === 'offers' ? '#0f172a' : mutedColor,
                  fontWeight: 700,
                  fontSize: '11.5px',
                  cursor: 'pointer',
                }}
              >
                <span>Offer Released Today</span>
                {dayOffersCount > 0 && (
                  <span
                    style={{
                      padding: '0 6px',
                      borderRadius: '999px',
                      fontSize: '10.5px',
                      background: subView === 'offers' ? 'rgba(15, 23, 42, 0.2)' : 'rgba(56, 189, 248, 0.18)',
                      color: subView === 'offers' ? '#0f172a' : '#38bdf8',
                    }}
                  >
                    {dayOffersCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Month Dropdown */}
          <select
            aria-label="Month"
            value={activeMonth}
            onChange={(e) => {
              const nextMonth = e.target.value;
              setSelectedMonth(nextMonth);
              const firstInMonth = allDates.find((d) => d.startsWith(nextMonth));
              if (firstInMonth) setSelectedDate(firstInMonth);
            }}
            style={{
              height: '32px',
              padding: '0 8px',
              borderRadius: '7px',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: 'inherit',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {availableMonths.map((m) => (
              <option key={m} value={m} style={optionStyle}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          {/* Date Dropdown */}
          <select
            aria-label="Date"
            value={activeDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              height: '32px',
              padding: '0 8px',
              borderRadius: '7px',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: 'inherit',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {datesInActiveMonth.map((d) => (
              <option key={d} value={d} style={optionStyle}>
                {Number(d.slice(-2))} ({d})
              </option>
            ))}
          </select>

          {/* Screenshot / Compact View Toggle */}
          <button
            type="button"
            onClick={() => setScreenshotMode((v) => !v)}
            style={{
              height: '32px',
              padding: '0 10px',
              borderRadius: '7px',
              border: screenshotMode ? '1px solid #10b981' : `1px solid ${borderColor}`,
              background: screenshotMode
                ? 'rgba(16, 185, 129, 0.2)'
                : subCardBg,
              color: screenshotMode ? '#34d399' : textColor,
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {screenshotMode ? '✓ Screenshot View' : 'Screenshot View'}
          </button>
        </div>
      </div>

      {subView === 'offers' ? (
        <div
          data-motion="reveal"
          style={{
            borderRadius: '10px',
            background: subCardBg,
            border: `1px solid ${borderColor}`,
            overflow: 'hidden',
          }}
        >
          {/* Offer Approved Today Toolbar */}
          {!screenshotMode && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 13px',
                borderBottom: `1px solid ${borderColor}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    gap: '3px',
                    padding: '2px',
                    borderRadius: '7px',
                    background: cardBg,
                    border: `1px solid ${borderColor}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOfferScope('day')}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '5px',
                      border: 'none',
                      background: offerScope === 'day' ? '#059669' : 'transparent',
                      color: offerScope === 'day' ? '#ffffff' : mutedColor,
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Selected Date ({dayOffersCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferScope('month')}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '5px',
                      border: 'none',
                      background: offerScope === 'month' ? '#059669' : 'transparent',
                      color: offerScope === 'month' ? '#ffffff' : mutedColor,
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Full {formatMonthLabel(activeMonth)} ({(monthStats.approvedOffers || []).length})
                  </button>
                </div>

                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: 'rgba(16, 185, 129, 0.14)',
                    color: '#34d399',
                  }}
                >
                  Approved: {offerSummary.approved}
                </span>
                {offerSummary.pending > 0 && (
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: 'rgba(245, 158, 11, 0.14)',
                      color: '#fbbf24',
                    }}
                  >
                    Pending / Other: {offerSummary.pending}
                  </span>
                )}
              </div>

              <input
                type="text"
                value={offerSearch}
                onChange={(e) => setOfferSearch(e.target.value)}
                placeholder="Search candidate, job, BU, approver..."
                style={{
                  height: '30px',
                  width: '230px',
                  padding: '0 10px',
                  borderRadius: '7px',
                  border: `1px solid ${borderColor}`,
                  background: 'rgba(15, 23, 42, 0.85)',
                  color: textColor,
                  fontSize: '12px',
                }}
              />
            </div>
          )}

          {/* 10-Column Offer Approved Today Table (Matches Sheet Col A–J) */}
          <div className="table-scroll" style={{ overflowX: 'auto' }}>
            <table className="daily-table" style={{ width: '100%', minWidth: screenshotMode ? '840px' : '980px', borderCollapse: 'collapse', fontSize: tableFont }}>
              <thead>
                <tr style={{ background: headerBg }}>
                  <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Business Unit</th>
                  <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Department</th>
                  <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Job Name</th>
                  <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Candidate Name</th>
                  <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Candidate Status</th>
                  <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Offer Shared Date</th>
                  <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Date Of Joining</th>
                  <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Channel</th>
                  <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Approval Status</th>
                  <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}`, whiteSpace: 'nowrap' }}>Approved By</th>
                </tr>
              </thead>
              <tbody>
                {approvedOfferRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '24px', color: mutedColor }}>
                      No offers found for {offerScope === 'month' ? formatMonthLabel(activeMonth) : formatReadableIsoDate(activeDate)}. Add rows to the <b>Offer Released Today</b> tab and run <b>TA Dashboard &gt; Publish now</b>.
                    </td>
                  </tr>
                ) : (
                  approvedOfferRows.map((row, idx) => {
                    const pill = getOfferApprovalPillStyle(row.approvalStatus);
                    return (
                      <tr key={`${row.candidateName}-${row.offerSharedDate}-${idx}`}>
                        <td style={{ padding: cellPad, borderBottom: rowBorder }}>{row.businessUnit}</td>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, color: mutedColor }}>{row.department}</td>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, fontWeight: 600 }}>{row.jobName}</td>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, fontWeight: 700, whiteSpace: 'nowrap' }}>{row.candidateName}</td>
                        <td style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder, whiteSpace: 'nowrap' }}>{row.candidateStatus}</td>
                        <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder, whiteSpace: 'nowrap' }}>{formatReadableIsoDate(row.offerSharedDate)}</td>
                        <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder, whiteSpace: 'nowrap' }}>{formatReadableIsoDate(row.dateOfJoining)}</td>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, whiteSpace: 'nowrap' }}>{row.channel}</td>
                        <td style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 9px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: pill.bg,
                              border: `1px solid ${pill.border}`,
                              color: pill.color,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {row.approvalStatus}
                          </span>
                        </td>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, fontWeight: 600, whiteSpace: 'nowrap' }}>{row.approvedBy}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* Top 2-Column Grid: Table 1 (Target vs Actual) + Table 2 (Stage Pipeline) */}
          <div
            className="daily-top-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: screenshotMode ? '10px' : '14px',
              marginBottom: screenshotMode ? '10px' : '14px',
            }}
          >
            {/* Table 1: Daily Target vs. Actual */}
            <div
              style={{
                borderRadius: '10px',
                background: subCardBg,
                border: `1px solid ${borderColor}`,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: screenshotMode ? '7px 10px' : '9px 13px', borderBottom: `1px solid ${borderColor}`, fontWeight: 700, fontSize: '12.5px' }}>
                1. Daily Target vs. Actual Summary
              </div>
              <div className="table-scroll" style={{ overflowX: 'auto' }}>
                <table className="daily-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: tableFont }}>
                  <thead>
                    <tr style={{ background: headerBg }}>
                      <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        Metric
                      </th>
                      <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        Target
                      </th>
                      <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        Actual
                      </th>
                      <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {targetRows.map((row) => (
                      <tr key={row.metric}>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, fontWeight: 600 }}>
                          {row.metric}
                        </td>
                        <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder, color: mutedColor, fontWeight: 600 }}>
                          {row.target}
                        </td>
                        <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder, fontWeight: 800 }}>
                          {row.actual}
                        </td>
                        <td style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: row.statusMeta.bg,
                              border: `1px solid ${row.statusMeta.border}`,
                              color: row.statusMeta.color,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {row.statusMeta.label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Table 2: Stage Pipeline & Movement vs Yesterday */}
            <div
              style={{
                borderRadius: '10px',
                background: subCardBg,
                border: `1px solid ${borderColor}`,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: screenshotMode ? '7px 10px' : '9px 13px', borderBottom: `1px solid ${borderColor}`, fontWeight: 700, fontSize: '12.5px' }}>
                2. Stage Pipeline &amp; Movement vs. Yesterday
              </div>
              <div className="table-scroll" style={{ overflowX: 'auto' }}>
                <table className="daily-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: tableFont }}>
                  <thead>
                    <tr style={{ background: headerBg }}>
                      <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        Stage
                      </th>
                      <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        Candidates
                      </th>
                      <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                        vs Yesterday
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stageRows.map((row) => (
                      <tr key={row.stage}>
                        <td style={{ padding: cellPad, borderBottom: rowBorder, fontWeight: 600 }}>
                          {row.stage}
                        </td>
                        <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder, fontWeight: 800 }}>
                          {row.today}
                        </td>
                        <td style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                          {row.delta > 0 ? (
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '1px 8px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                background: 'rgba(16, 185, 129, 0.14)',
                                border: '1px solid rgba(16, 185, 129, 0.45)',
                                color: '#10b981',
                              }}
                            >
                              {row.movementLabel}
                            </span>
                          ) : (
                            <span style={{ fontSize: '11.5px', color: mutedColor }}>
                              No Changes
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Table 3: Recruiter Activity & MTD Closures */}
          <div
            data-motion="reveal"
            style={{
              borderRadius: '10px',
              background: subCardBg,
              border: `1px solid ${borderColor}`,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                padding: screenshotMode ? '7px 10px' : '9px 13px',
                borderBottom: `1px solid ${borderColor}`,
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '12.5px' }}>
                3. Recruiter Activity &amp; Closures ({formatMonthLabel(activeMonth)} MTD)
              </span>

              {useTwoColRecruiters && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', fontSize: '11.5px', fontWeight: 700 }}>
                  <span>Positions: <b className="mono">{recruiterTable.totals.positionsAssigned}</b></span>
                  <span>CVs Shared: <b className="mono">{recruiterTable.totals.cvsShared}</b></span>
                  <span>Interviews: <b className="mono">{recruiterTable.totals.interviewsScheduled}</b></span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    Closures MTD: {renderMtdPill(recruiterTable.totals.closuresMtd, () => openMtdCandidatesModal(null), true)}
                  </span>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: useTwoColRecruiters ? 'repeat(2, minmax(0, 1fr))' : '1fr',
                gap: useTwoColRecruiters ? '1px' : '0',
                background: useTwoColRecruiters ? borderColor : 'transparent',
              }}
            >
              {recruiterHalves.map((halfRows, halfIdx) => (
                <div key={halfIdx} className="table-scroll" style={{ overflowX: 'auto', background: subCardBg }}>
                  <table className="daily-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: tableFont }}>
                    <thead>
                      <tr style={{ background: headerBg }}>
                        <th style={{ textAlign: 'left', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                          Recruiter
                        </th>
                        <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                          {useTwoColRecruiters ? 'Pos.' : 'Positions Assigned'}
                        </th>
                        <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                          {useTwoColRecruiters ? 'CVs' : 'CVs Shared (TA Shortlist)'}
                        </th>
                        <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                          {useTwoColRecruiters ? 'Int.' : 'Interviews Scheduled'}
                        </th>
                        <th style={{ textAlign: 'center', padding: thPad, fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>
                          Closures (MTD)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {!useTwoColRecruiters && (
                        <tr style={{ background: 'rgba(56, 189, 248, 0.12)', fontWeight: 800 }}>
                          <td style={{ padding: cellPad, borderBottom: `1px solid ${borderColor}` }}>
                            Total
                          </td>
                          <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: `1px solid ${borderColor}` }}>
                            {recruiterTable.totals.positionsAssigned}
                          </td>
                          <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: `1px solid ${borderColor}` }}>
                            {recruiterTable.totals.cvsShared}
                          </td>
                          <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: `1px solid ${borderColor}` }}>
                            {recruiterTable.totals.interviewsScheduled}
                          </td>
                          <td style={{ textAlign: 'center', padding: cellPad, borderBottom: `1px solid ${borderColor}` }}>
                            {renderMtdPill(recruiterTable.totals.closuresMtd, () => openMtdCandidatesModal(null), true)}
                          </td>
                        </tr>
                      )}

                      {halfRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '18px', color: mutedColor }}>
                            No recruiter rows found. Run <b>TA Dashboard &gt; Publish now</b> in Google Sheets to sync.
                          </td>
                        </tr>
                      ) : (
                        halfRows.map((r) => (
                          <tr key={r.name}>
                            <td style={{ padding: cellPad, borderBottom: rowBorder, fontWeight: 600, whiteSpace: 'nowrap' }}>
                              {r.name}
                            </td>
                            <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                              {r.positionsAssigned}
                            </td>
                            <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                              {r.cvsShared}
                            </td>
                            <td className="mono" style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                              {r.interviewsScheduled}
                            </td>
                            <td style={{ textAlign: 'center', padding: cellPad, borderBottom: rowBorder }}>
                              {renderMtdPill(r.closuresMtd, () => openMtdCandidatesModal(r), false)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Closures (MTD) Candidate Details Modal */}
      {mtdModal && (
        <div
          className="fc-modal-backdrop"
          onClick={() => setMtdModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.72)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 9999,
          }}
        >
          <div
            className="fc-modal-panel"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '1060px',
              maxHeight: '84vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '14px',
              background: '#0f172a',
              border: `1px solid ${borderColor}`,
              color: textColor,
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                padding: '14px 18px',
                borderBottom: `1px solid ${borderColor}`,
                background: headerBg,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '16px' }}>{mtdModal.title}</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: mutedColor }}>
                  {mtdModal.subtitle} · Showing <b>{filteredModalCandidates.length}</b> candidate{filteredModalCandidates.length === 1 ? '' : 's'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="text"
                  value={mtdSearch}
                  onChange={(e) => setMtdSearch(e.target.value)}
                  placeholder="Search candidate, role, BU, recruiter..."
                  style={{
                    height: '32px',
                    width: '240px',
                    padding: '0 10px',
                    borderRadius: '7px',
                    border: `1px solid ${borderColor}`,
                    background: 'rgba(15, 23, 42, 0.85)',
                    color: textColor,
                    fontSize: '12px',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setMtdModal(null)}
                  style={{
                    height: '32px',
                    padding: '0 10px',
                    borderRadius: '7px',
                    border: `1px solid ${borderColor}`,
                    background: 'transparent',
                    color: textColor,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✕ Close
                </button>
              </div>
            </div>

            <div style={{ overflow: 'auto', flex: 1 }}>
              {filteredModalCandidates.length === 0 ? (
                <div style={{ padding: '32px 20px', textAlign: 'center', color: mutedColor, fontSize: '13px' }}>
                  {mtdModal.candidates.length === 0
                    ? 'Candidate details will populate right after you run TA Dashboard > Publish now in Google Sheets.'
                    : 'No candidates match your search.'}
                </div>
              ) : (
                <table style={{ width: '100%', minWidth: '880px', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ background: subCardBg, position: 'sticky', top: 0 }}>
                      <th style={{ textAlign: 'center', padding: '9px 10px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>#</th>
                      <th style={{ textAlign: 'left', padding: '9px 12px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>Candidate</th>
                      <th style={{ textAlign: 'left', padding: '9px 12px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>Role</th>
                      <th style={{ textAlign: 'left', padding: '9px 12px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>BU / Department</th>
                      <th style={{ textAlign: 'left', padding: '9px 12px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>Recruiter</th>
                      <th style={{ textAlign: 'center', padding: '9px 10px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>Joining Date</th>
                      <th style={{ textAlign: 'center', padding: '9px 10px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>Offer Date</th>
                      <th style={{ textAlign: 'left', padding: '9px 12px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>Channel / Source</th>
                      <th style={{ textAlign: 'right', padding: '9px 12px', fontSize: '10.5px', textTransform: 'uppercase', color: mutedColor, borderBottom: `1px solid ${borderColor}` }}>CTC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModalCandidates.map((c, idx) => (
                      <tr key={`${c.name}-${c.joiningDate}-${idx}`}>
                        <td className="mono" style={{ textAlign: 'center', padding: '8px 10px', borderBottom: rowBorder, color: mutedColor }}>{idx + 1}</td>
                        <td style={{ padding: '8px 12px', borderBottom: rowBorder, fontWeight: 700 }}>{c.name}</td>
                        <td style={{ padding: '8px 12px', borderBottom: rowBorder }}>{c.role}</td>
                        <td style={{ padding: '8px 12px', borderBottom: rowBorder }}>
                          <div>{c.businessUnit}</div>
                          <div style={{ fontSize: '11px', color: mutedColor }}>{c.department}</div>
                        </td>
                        <td style={{ padding: '8px 12px', borderBottom: rowBorder, fontWeight: 600 }}>{c.recruiter}</td>
                        <td className="mono" style={{ textAlign: 'center', padding: '8px 10px', borderBottom: rowBorder, whiteSpace: 'nowrap' }}>{formatReadableIsoDate(c.joiningDate)}</td>
                        <td className="mono" style={{ textAlign: 'center', padding: '8px 10px', borderBottom: rowBorder, whiteSpace: 'nowrap', color: mutedColor }}>{formatReadableIsoDate(c.offerDate)}</td>
                        <td style={{ padding: '8px 12px', borderBottom: rowBorder }}>
                          <div>{c.channel}</div>
                          <div style={{ fontSize: '11px', color: mutedColor }}>{c.source}</div>
                        </td>
                        <td className="mono" style={{ textAlign: 'right', padding: '8px 12px', borderBottom: rowBorder, fontWeight: 700, whiteSpace: 'nowrap' }}>{c.ctc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- small chart pieces & expandable rows ---------- */

const PILL_VARIANTS = {
  yetToOffer: {
    bg: 'rgba(129, 140, 248, 0.14)',
    border: 'rgba(129, 140, 248, 0.45)',
    color: '#a5b4fc',
  },
  offered: {
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.45)',
    color: '#38bdf8',
  },
  joined: {
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(16, 185, 129, 0.48)',
    color: '#34d399',
  },
};

function MetricCellButton({ value, onClick, variant = 'offered' }) {
  const numVal = Number(value) || 0;
  if (numVal <= 0) {
    return <span className="bu-zero">0</span>;
  }
  const st = PILL_VARIANTS[variant] || PILL_VARIANTS.offered;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title="Click to view candidate details"
      className="bu-metric-pill"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: '30px',
        background: st.bg,
        border: `1px solid ${st.border}`,
        borderRadius: '6px',
        padding: '2px 9px',
        color: st.color,
        fontWeight: 700,
        fontSize: '12.5px',
        fontVariantNumeric: 'tabular-nums',
        cursor: 'pointer',
        transition: 'transform 0.14s ease, filter 0.14s ease',
      }}
    >
      {fmt(numVal)}
    </button>
  );
}

function BuChevron({ open }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`bu-chevron${open ? ' open' : ''}`}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function FulfillmentCell({ joined = 0, offered = 0, total = 0, isSubtotal = false }) {
  const tot = Number(total) || 0;
  const j = Number(joined) || 0;
  const o = Number(offered) || 0;
  if (tot <= 0) {
    return <span className="bu-zero">—</span>;
  }
  const joinedPct = Math.min(100, (j / tot) * 100);
  const offeredPct = Math.min(100 - joinedPct, (o / tot) * 100);
  const totalPct = Math.min(100, ((j + o) / tot) * 100);
  const pctColor =
    totalPct >= 60 ? '#34d399' : totalPct >= 35 ? '#38bdf8' : '#cbd5e1';

  return (
    <div
      title={`Joined: ${fmt(j)} (${joinedPct.toFixed(1)}%) · Offered: ${fmt(o)} (${offeredPct.toFixed(1)}%) · Total: ${fmt(tot)}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: '9px',
        width: '100%',
      }}
    >
      <div
        style={{
          width: '66px',
          height: '6px',
          borderRadius: '999px',
          background: 'rgba(148, 163, 184, 0.16)',
          overflow: 'hidden',
          display: 'flex',
          flexShrink: 0,
        }}
      >
        {joinedPct > 0 && (
          <div
            style={{
              width: `${joinedPct}%`,
              height: '100%',
              background: '#10b981',
              transition: 'width 680ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}
        {offeredPct > 0 && (
          <div
            style={{
              width: `${offeredPct}%`,
              height: '100%',
              background: '#38bdf8',
              transition: 'width 680ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}
      </div>
      <span
        style={{
          minWidth: '42px',
          textAlign: 'right',
          fontSize: '12px',
          fontWeight: isSubtotal ? 800 : 700,
          color: pctColor,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {totalPct.toFixed(1)}%
      </span>
    </div>
  );
}

/* ---------- Quick Search Command Palette (Ctrl+K / Cmd+K) ---------- */

function QuickSearchModal({
  open,
  onClose,
  data,
  hiringManagers = [],
  onSelectBu,
  onSelectHm,
  onSelectJob,
  onSelectTab,
  onOpenAttritionModal,
}) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    if (!open || !data) return [];
    const q = query.trim().toLowerCase();
    const out = [];

    // 1. Dashboard Sections & Quick Jumps
    const sections = [
      { id: 'sec-reports', title: 'Reports Overview', sub: 'MoM Trend, Funnel, Cost/ROI, Channel & Recruiters', badge: 'Tab', color: '#34d399', action: () => onSelectTab('reports') },
      { id: 'sec-funnel', title: 'Stage-Wise Recruitment Funnel', sub: 'Jump to conversion & joining bifurcation', badge: 'Section', color: '#38bdf8', action: () => { onSelectTab('reports'); setTimeout(() => document.getElementById('recruitment-funnel-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); } },
      { id: 'sec-attrition', title: 'Attrition & Workforce Analytics', sub: 'Monthly matrix, Manager Band L1/L2/L3 & exits', badge: 'Tab', color: '#fca5a5', action: () => onSelectTab('attrition') },
      { id: 'sec-attr-modal', title: 'Current Month Attrition BU Split', sub: 'Open exited employees modal for current month', badge: 'Modal', color: '#f87171', action: () => onOpenAttritionModal() },
      { id: 'sec-daily', title: 'Daily Recruitment Snapshot', sub: 'Targets, stage movement & offers released today', badge: 'Tab', color: '#fde047', action: () => onSelectTab('daily') },
      { id: 'sec-compliance', title: 'Compliance & SLA Tracker', sub: 'Daily, weekly, monthly & ongoing governance', badge: 'Tab', color: '#a5b4fc', action: () => onSelectTab('compliance') },
    ];

    sections.forEach((s) => {
      if (!q || s.title.toLowerCase().includes(q) || s.sub.toLowerCase().includes(q)) {
        out.push({ group: 'Navigation', ...s });
      }
    });

    // 2. Business Units
    const bus = (data.businessUnits || []).filter(
      (b) => !q || String(b.label || '').toLowerCase().includes(q)
    );
    bus.slice(0, q ? 6 : 4).forEach((b) => {
      out.push({
        group: 'Business Units',
        id: `bu-${b.unitKey || 'u'}-${b.label}`,
        title: b.label,
        sub: `${fmt(b.manpower?.openRoles)} open roles · ${fmt(b.manpower?.pending)} pending · ${fmt(b.manpower?.total)} total`,
        badge: 'BU',
        color: '#34d399',
        action: () => onSelectBu(b.label),
      });
    });

    // 3. Hiring Managers
    if (q) {
      hiringManagers
        .filter((hm) => hm.toLowerCase().includes(q))
        .slice(0, 6)
        .forEach((hm) => {
          out.push({
            group: 'Hiring Managers',
            id: `hm-${hm}`,
            title: hm,
            sub: 'Filter Manpower table by this Hiring Manager',
            badge: 'HM',
            color: '#38bdf8',
            action: () => onSelectHm(hm),
          });
        });

      // 4. Jobs / Requisitions
      (data.jobs || [])
        .filter((j) =>
          [j.jobId, j.role, j.department, j.businessUnit, j.hiringManager]
            .some((v) => String(v || '').toLowerCase().includes(q))
        )
        .slice(0, 8)
        .forEach((j, idx) => {
          out.push({
            group: 'Jobs & Requisitions',
            id: `job-${j.jobId}-${idx}`,
            title: `${j.jobId} — ${j.role || 'Role'}`,
            sub: `${j.businessUnit || '—'} · ${j.department || '—'} · Pending: ${fmt(j.pending)}`,
            badge: j.status || 'Job',
            color: '#fde047',
            action: () => onSelectJob(j),
          });
        });

      // 5. Exited / Roster Employees (from Attrition data)
      const empList = Array.isArray(data.attrition?.records) ? data.attrition.records : [];
      empList
        .filter((e) =>
          [e.fullName, e.empId, e.department, e.directManager, e.businessUnit, e.designation]
            .some((v) => String(v || '').toLowerCase().includes(q))
        )
        .slice(0, 6)
        .forEach((e, idx) => {
          out.push({
            group: 'Employees (Attrition Roster)',
            id: `emp-${e.empId}-${idx}`,
            title: `${e.fullName || '—'} (${e.empId || '—'})`,
            sub: `${e.businessUnit || '—'} · ${e.department || '—'} · Mgr: ${e.directManager || '—'}${e.isExited && e.exitDate ? ` · Exited ${formatReadableIsoDate(e.exitDate)}` : ''}`,
            badge: e.isExited ? 'Exited' : 'Active',
            color: e.isExited ? '#fca5a5' : '#34d399',
            action: () => onSelectTab('attrition'),
          });
        });
    }

    return out;
  }, [open, data, query, hiringManagers, onSelectBu, onSelectHm, onSelectJob, onSelectTab, onOpenAttritionModal]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (results.length > 0 ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (results.length > 0 ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      results[activeIdx].action();
      onClose();
    }
  };

  return (
    <div
      className="fc-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '10vh 16px 24px',
      }}
    >
      <div
        className="fc-modal-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '640px',
          borderRadius: '16px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '72vh',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search Job ID, role, Hiring Manager, Business Unit, or employee..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f8fafc',
              fontSize: '14.5px',
              fontWeight: 500,
            }}
          />
          <kbd
            style={{
              padding: '2px 7px',
              borderRadius: '5px',
              fontSize: '10.5px',
              fontWeight: 700,
              color: '#94a3b8',
              background: 'rgba(255, 255, 255, 0.07)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
            }}
          >
            ESC
          </kbd>
        </div>

        <div style={{ overflowY: 'auto', padding: '8px' }}>
          {results.length === 0 ? (
            <div style={{ padding: '28px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
              No matches for “{query}”. Try a Job ID, Business Unit, Hiring Manager, or employee name.
            </div>
          ) : (
            results.map((item, idx) => {
              const showGroup = idx === 0 || results[idx - 1].group !== item.group;
              const isSelected = idx === activeIdx;
              return (
                <Fragment key={item.id}>
                  {showGroup && (
                    <div
                      style={{
                        padding: '8px 10px 4px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        color: '#94a3b8',
                      }}
                    >
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '9px 12px',
                      borderRadius: '9px',
                      border: isSelected ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid transparent',
                      background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
                      color: '#f1f5f9',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.sub}
                      </div>
                    </div>
                    <span
                      style={{
                        flexShrink: 0,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        color: item.color,
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                      }}
                    >
                      {item.badge}
                    </span>
                  </button>
                </Fragment>
              );
            })
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '11px',
            color: '#94a3b8',
            background: 'rgba(0, 0, 0, 0.2)',
          }}
        >
          <span>↑↓ Navigate · Enter to open</span>
          <span>{results.length} {results.length === 1 ? 'result' : 'results'}</span>
        </div>
      </div>
    </div>
  );
}

function JobHealthBadge({ health }) {
  const h = norm(health);
  if (!h || h === '—' || h === '-') return <span>—</span>;

  let bg = 'rgba(148, 163, 184, 0.15)';
  let border = 'rgba(148, 163, 184, 0.4)';
  let color = '#94a3b8';

  if (h.includes('track')) {
    bg = 'rgba(16, 185, 129, 0.16)';
    border = 'rgba(16, 185, 129, 0.5)';
    color = '#10b981';
  } else if (h.includes('delay')) {
    bg = 'rgba(234, 179, 8, 0.16)';
    border = 'rgba(234, 179, 8, 0.5)';
    color = '#eab308';
  } else if (h.includes('critical') || h.includes('crit')) {
    bg = 'rgba(239, 68, 68, 0.16)';
    border = 'rgba(239, 68, 68, 0.5)';
    color = '#f87171';
  } else if (h.includes('close')) {
    bg = 'rgba(148, 163, 184, 0.14)';
    border = 'rgba(148, 163, 184, 0.35)';
    color = '#94a3b8';
  }

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
        background: bg,
        border: `1px solid ${border}`,
        color,
        whiteSpace: 'nowrap',
      }}
    >
      {health}
    </span>
  );
}

/* ---------- Expandable Business Unit Jobs Table ---------- */

function BuJobsRow({ buLabel, allJobs, onOpenJobModal, selectedHm = 'all' }) {
  const buJobs = useMemo(() => {
    return (allJobs || [])
      .filter((j) => j.businessUnit === buLabel && (selectedHm === 'all' || norm(j.hiringManager) === norm(selectedHm)))
      .sort((a, b) => norm(a.department).localeCompare(norm(b.department)));
  }, [buLabel, allJobs, selectedHm]);

  if (!buJobs.length) return null;

  return (
    <tr className="fc-expand-row">
      <td colSpan={17} style={{ padding: '14px 18px', background: 'rgba(0, 0, 0, 0.2)', borderBottom: '2px solid rgba(128,128,128,0.15)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#eab308', letterSpacing: '0.02em' }}>
            {buLabel} — {fmt(buJobs.length)} Jobs (Sorted by Department)
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#f59e0b', fontWeight: 600 }}>
            <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(245, 158, 11, 0.28)', border: '1px solid #f59e0b', display: 'inline-block' }} />
            Highlighted row = Replacement Role
          </div>
        </div>
        <div className="table-scroll">
          <table className="jobs" style={{ margin: 0, width: '100%' }}>
            <thead>
              <tr>
                <th>Department</th>
                <th>Job ID</th>
                <th>Role</th>
                <th>Cat.</th>
                <th>Status</th>
                <th className="n">Total</th>
                <th className="n" title="Req Activation Date">Req Act.</th>
                <th className="n" title="Top of Funnel">Top Funnel</th>
                <th className="n" title="TA Shortlisted">TA Short.</th>
                <th className="n" title="Resume Screen Pending">Resume Pend.</th>
                <th className="n" title="Candidates in R1">R1 Cand.</th>
                <th className="n" title="R1 Select">R1 Sel.</th>
                <th className="n" title="Candidates in R2">R2 Cand.</th>
                <th className="n" title="R2 Select">R2 Sel.</th>
                <th className="n" title="Candidates in R3">R3 Cand.</th>
                <th className="n" title="R3 Select">R3 Sel.</th>
                <th className="n">Yet to offer</th>
                <th className="n">Offered</th>
                <th className="n">Joined</th>
                <th className="n">Pending</th>
              </tr>
            </thead>
            <tbody>
              {buJobs.map((j, idx) => {
                const isReplacementRole =
                  Boolean(j.isReplacement) ||
                  Number(j.replacement) > 0 ||
                  norm(j.category).includes('replace');

                const repRowStyle = isReplacementRole
                  ? {
                      background: 'rgba(245, 158, 11, 0.16)',
                      boxShadow: 'inset 4px 0 0 #f59e0b',
                    }
                  : undefined;

                return (
                  <tr key={`${j.unitKey || 'u'}-${j.jobId}-${j.role || ''}-${j.department || ''}-${idx}`} style={repRowStyle}>
                    <td style={{ fontWeight: 600 }}>{j.department || '—'}</td>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      <span style={isReplacementRole ? { color: '#fbbf24', fontWeight: 700 } : undefined}>
                        {j.jobId}
                      </span>
                      {isReplacementRole && (
                        <span
                          title="Replacement Position"
                          style={{
                            marginLeft: '6px',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: 700,
                            background: 'rgba(245, 158, 11, 0.25)',
                            border: '1px solid rgba(245, 158, 11, 0.6)',
                            color: '#fde68a',
                            verticalAlign: 'middle',
                          }}
                        >
                          REPLACEMENT{Number(j.replacement) > 1 ? ` (${j.replacement})` : ''}
                        </span>
                      )}
                    </td>
                    <td>{j.role || '—'}</td>
                    <td>{j.category || '—'}</td>
                    <td>{j.status && j.status !== '—' ? <StatusBadge status={j.status} /> : '—'}</td>
                    <td className="n">{fmt(j.total)}</td>
                    <td className="n" style={{ fontSize: '12px' }}>{j.reqActivationDate || '—'}</td>
                    <td className="n">{fmt(j.topOfFunnel)}</td>
                    <td className="n">{fmt(j.taShortlisted)}</td>
                    <td className="n">{fmt(j.resumeScreenPending)}</td>
                    <td className="n">{fmt(j.candidatesR1)}</td>
                    <td className="n">{fmt(j.r1Select)}</td>
                    <td className="n">{fmt(j.candidatesR2)}</td>
                    <td className="n">{fmt(j.r2Select)}</td>
                    <td className="n">{fmt(j.candidatesR3)}</td>
                    <td className="n">{fmt(j.r3Select)}</td>
                    <td className="n"><MetricCellButton value={j.yetToOffer} onClick={() => onOpenJobModal(j, 'yetToOffer')} /></td>
                    <td className="n"><MetricCellButton value={j.offered} onClick={() => onOpenJobModal(j, 'offered')} /></td>
                    <td className="n"><MetricCellButton value={j.joined} onClick={() => onOpenJobModal(j, 'joined')} /></td>
                    <td className="n strong">{fmt(j.pending)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </td>
    </tr>
  );
}

function StatusBadge({ status }) {
  const key = norm(status);
  const cls = key === 'open' ? 'open' : key === 'closed' ? 'closed' : 'warn';
  return <span className={`badge ${cls}`}><i aria-hidden="true" />{status || '—'}</span>;
}

/* ---------- Merge helpers across MU + TETR ---------- */

function mergeMomSeries(muSeries = [], tetrSeries = []) {
  const map = {};
  for (const item of [...muSeries, ...tetrSeries]) {
    if (!item || !item.month) continue;
    if (!map[item.month]) {
      map[item.month] = { month: item.month, offered: 0, joined: 0, byBu: {}, offeredCandidates: [], joinedCandidates: [] };
    }
    const target = map[item.month];
    target.offered += item.offered || 0;
    target.joined += item.joined || 0;
    if (item.byBu) {
      for (const [buName, counts] of Object.entries(item.byBu)) {
        if (!target.byBu[buName]) target.byBu[buName] = { offered: 0, joined: 0 };
        target.byBu[buName].offered += counts.offered || 0;
        target.byBu[buName].joined += counts.joined || 0;
      }
    }
    if (Array.isArray(item.offeredCandidates)) target.offeredCandidates.push(...item.offeredCandidates);
    if (Array.isArray(item.joinedCandidates)) target.joinedCandidates.push(...item.joinedCandidates);
  }
  return Object.keys(map).sort().map((m) => map[m]);
}

function mergeChannelBreakdown(muBk = {}, tetrBk = {}) {
  const out = {};
  const keys = new Set([...Object.keys(muBk), ...Object.keys(tetrBk)]);
  keys.forEach((k) => { out[k] = (muBk[k] || 0) + (tetrBk[k] || 0); });
  return out;
}

function mergeChannelBreakdownByBu(muByBu = {}, tetrByBu = {}) {
  const out = {};
  const bus = new Set([...Object.keys(muByBu), ...Object.keys(tetrByBu)]);
  bus.forEach((buName) => {
    out[buName] = mergeChannelBreakdown(muByBu[buName] || {}, tetrByBu[buName] || {});
  });
  return out;
}

function mergeEfficiencyMap(muMap = {}, tetrMap = {}) {
  const out = {};
  const keys = new Set([...Object.keys(muMap), ...Object.keys(tetrMap)]);
  keys.forEach((ch) => {
    const muStats = muMap[ch] || { applied: 0, joined: 0 };
    const tetrStats = tetrMap[ch] || { applied: 0, joined: 0 };
    out[ch] = {
      applied: muStats.applied + tetrStats.applied,
      joined: muStats.joined + tetrStats.joined
    };
  });
  return out;
}

function mergeEfficiencyMapByBu(muByBu = {}, tetrByBu = {}) {
  const out = {};
  const bus = new Set([...Object.keys(muByBu), ...Object.keys(tetrByBu)]);
  bus.forEach((buName) => {
    out[buName] = mergeEfficiencyMap(muByBu[buName] || {}, tetrByBu[buName] || {});
  });
  return out;
}

function mergeMonthlyEfficiency(muMonthly = {}, tetrMonthly = {}) {
  const out = {};
  const months = new Set([...Object.keys(muMonthly), ...Object.keys(tetrMonthly)]);
  months.forEach((ym) => {
    out[ym] = mergeEfficiencyMap(muMonthly[ym] || {}, tetrMonthly[ym] || {});
  });
  return out;
}

function mergeMonthlyEfficiencyByBu(muByBu = {}, tetrByBu = {}) {
  const out = {};
  const bus = new Set([...Object.keys(muByBu), ...Object.keys(tetrByBu)]);
  bus.forEach((buName) => {
    out[buName] = mergeMonthlyEfficiency(muByBu[buName] || {}, tetrByBu[buName] || {});
  });
  return out;
}

function mergeChannelMom(muMom = [], tetrMom = []) {
  const map = {};
  for (const item of [...muMom, ...tetrMom]) {
    if (!item || !item.month) continue;
    if (!map[item.month]) {
      map[item.month] = { month: item.month, internalGroup: 0, businessReference: 0, external: 0, totalJoined: 0, externalPct: 0 };
    }
    const target = map[item.month];
    target.internalGroup += item.internalGroup || 0;
    target.businessReference += item.businessReference || 0;
    target.external += item.external || 0;
    target.totalJoined += item.totalJoined || 0;
  }
  return Object.keys(map).sort().map((ym) => {
    const obj = map[ym];
    const extPct = obj.totalJoined > 0 ? Math.round((obj.external / obj.totalJoined) * 1000) / 10 : 0;
    return { ...obj, externalPct: extPct };
  });
}

function mergeChannelMomByBu(muMap = {}, tetrMap = {}) {
  const out = {};
  const bus = new Set([...Object.keys(muMap), ...Object.keys(tetrMap)]);
  bus.forEach((buName) => {
    out[buName] = mergeChannelMom(muMap[buName] || [], tetrMap[buName] || []);
  });
  return out;
}

function mergeFunnelMonthlyBuckets(m1 = {}, m2 = {}) {
  const out = {};
  const months = new Set([...Object.keys(m1), ...Object.keys(m2)]);
  months.forEach((ym) => {
    const a = m1[ym] || {};
    const b = m2[ym] || {};
    const combined = {};
    ALL_FUNNEL_KEYS.forEach((k) => {
      combined[k] = (Number(a[k]) || 0) + (Number(b[k]) || 0);
    });
    out[ym] = combined;
  });
  return out;
}

function mergeFunnelAnalytics(muFa = {}, tetrFa = {}) {
  const recruiters = Array.from(
    new Set([...(muFa.recruiters || []), ...(tetrFa.recruiters || [])])
  ).sort((a, b) => a.localeCompare(b));

  const byMonth = mergeFunnelMonthlyBuckets(muFa.byMonth, tetrFa.byMonth);

  const byBu = { ...(muFa.byBu || {}), ...(tetrFa.byBu || {}) };

  const byRecruiter = {};
  const allRecKeys = new Set([
    ...Object.keys(muFa.byRecruiter || {}),
    ...Object.keys(tetrFa.byRecruiter || {}),
  ]);
  allRecKeys.forEach((rName) => {
    byRecruiter[rName] = mergeFunnelMonthlyBuckets(
      muFa.byRecruiter?.[rName],
      tetrFa.byRecruiter?.[rName]
    );
  });

  const byBuAndRecruiter = {
    ...(muFa.byBuAndRecruiter || {}),
    ...(tetrFa.byBuAndRecruiter || {}),
  };

  return {
    recruiters,
    byMonth,
    byBu,
    byRecruiter,
    byBuAndRecruiter,
  };
}
/* ---------- Option 2: Dual-Brand Lockup (Masters' Union | TETR) ---------- */

function DualBrandLockup({ activeUnit = 'overall' }) {
  const [muImgError, setMuImgError] = useState(false);
  const [tetrImgError, setTetrImgError] = useState(false);

  const muDimmed = activeUnit === 'tetr';
  const tetrDimmed = activeUnit === 'mu';

  return (
    <div
      className="opt6-brand-lockup"
      aria-label="Masters' Union and TETR"
      style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}
    >
      {/* Masters' Union Brand Mark */}
      <div
        className="opt6-brand-item"
        style={{
          opacity: muDimmed ? 0.45 : 1,
          transition: 'opacity 0.16s ease',
          display: 'inline-flex',
          alignItems: 'center',
        }}
        title="Masters' Union"
      >
        {!muImgError ? (
          <img
            src="/logos/mu-logo.png"
            alt="Masters' Union"
            onError={() => setMuImgError(true)}
            style={{
              height: '36px',
              width: 'auto',
              objectFit: 'contain',
              display: 'block',
              mixBlendMode: 'screen',
              filter: 'brightness(1.14)',
            }}
          />
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 17.5L9.5 6.5L12 13L16.5 6.5L20 17.5"
                stroke="#f8fafc"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.02 }}>
              <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
                masters’
              </span>
              <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
                union
              </span>
            </div>
          </div>
        )}
      </div>

      <span className="opt6-brand-sep" aria-hidden="true" />

      {/* TETR Brand Mark */}
      <div
        className="opt6-brand-item"
        style={{
          opacity: tetrDimmed ? 0.45 : 1,
          transition: 'opacity 0.16s ease',
          display: 'inline-flex',
          alignItems: 'center',
        }}
        title="TETR College of Business"
      >
        {!tetrImgError ? (
          <img
            src="/logos/tetr-logo.png"
            alt="TETR"
            onError={() => setTetrImgError(true)}
            style={{
              height: '30px',
              width: 'auto',
              objectFit: 'contain',
              display: 'block',
              borderRadius: '4px',
            }}
          />
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
            <span
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '5px',
                background: '#059669',
                border: '1px solid rgba(16, 185, 129, 0.6)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#090d16',
                fontWeight: 900,
                fontSize: '14px',
                lineHeight: 1,
              }}
            >
              T
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', letterSpacing: '0.04em' }}>
                TETR
              </span>
              <span style={{ fontSize: '8.5px', fontWeight: 600, color: '#94a3b8', letterSpacing: '0.02em' }}>
                College of Business
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
/* ---------- Attrition & Retention Analytics Section ---------- */

const SALARY_BRACKETS = [
  'Up to 12 LPA',
  '12-18 LPA',
  '18-30 LPA',
  '30-50 LPA',
  '50-80 LPA',
  '80+ LPA',
];

const TENURE_BUCKETS = [
  { key: '0-30 Days', color: '#f87171', label: '0–30 Days' },
  { key: '31-90 Days', color: '#fb923c', label: '31–90 Days' },
  { key: '91-180 Days', color: '#facc15', label: '91–180 Days' },
  { key: '6-12 Months', color: '#38bdf8', label: '6–12 Months' },
  { key: '1-2 Years', color: '#2dd4bf', label: '1–2 Years' },
  { key: '2+ Years', color: '#34d399', label: '2+ Years' },
];

const AGE_BAND_ORDER = ['<25', '25-30', '31-35', '36-40', '40+', 'Unknown'];

const MANAGER_BAND_ORDER = ['L1', 'L2', 'L3'];

const MANAGER_BAND_LABELS = {
  L1: 'L1 · Leadership',
  L2: 'L2 · Heads & Sr. Mgrs',
  L3: 'L3 · Team Leads & Mgrs',
};

function formatMonthLong(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  if (!m) return ym;
  const idx = parseInt(m[2], 10) - 1;
  return `${MONTH_NAMES[idx] || m[2]} ${m[1]}`;
}

function formatHcNum(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? fmt(n) : n.toFixed(1);
}

function getMonthlyAttrHeatStyle(pct, minPct, maxPct) {
  if (!Number.isFinite(pct) || maxPct <= 0) {
    return { bg: 'rgba(16, 185, 129, 0.14)', color: '#6ee7b7' };
  }
  if (maxPct <= minPct) {
    return { bg: 'rgba(234, 179, 8, 0.22)', color: '#fde047' };
  }

  const t = Math.max(0, Math.min(1, (pct - minPct) / (maxPct - minPct)));
  // Smooth Green (145°) -> Amber-Yellow (45°) -> Red (0°) scale
  const hue = Math.round(
    t <= 0.5 ? 145 - (t / 0.5) * 100 : 45 - ((t - 0.5) / 0.5) * 45
  );
  const alpha = (0.18 + t * 0.14).toFixed(2);

  return {
    bg: `hsla(${hue}, 78%, 45%, ${alpha})`,
    color: `hsl(${hue}, 88%, 74%)`,
  };
}

function getAnnualisedHeatStyle(pct) {
  if (pct <= 65) return { bg: 'rgba(16, 185, 129, 0.22)', color: '#6ee7b7' };
  if (pct <= 82) return { bg: 'rgba(234, 179, 8, 0.22)', color: '#fde047' };
  if (pct <= 92) return { bg: 'rgba(249, 115, 22, 0.24)', color: '#fdba74' };
  return { bg: 'rgba(239, 68, 68, 0.28)', color: '#fca5a5' };
}

function AttritionAnalyticsSection({
  attritionData,
  unitKey,
  selectedBu,
}) {
  const [periodMode, setPeriodMode] = useState('fy26_27'); // 'fy26_27' | 'fy25_26' | 'all_from_jun25'
  const [buFilter, setBuFilter] = useState(selectedBu || 'all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [managerBandFilter, setManagerBandFilter] = useState('all');
  const [managerFilter, setManagerFilter] = useState('all');
  const [empTypeFilter, setEmpTypeFilter] = useState('all');
  const [salaryFilter, setSalaryFilter] = useState('all');

  const [rateTab, setRateTab] = useState('department'); // 'department' | 'businessUnit' | 'manager' | 'managerBand' | 'band'
  const [rateSort, setRateSort] = useState('rate'); // 'rate' | 'exits'
  const [demoTab, setDemoTab] = useState('age'); // 'age' | 'gender' | 'location'
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState(null);
  const [matrixSalaryMode, setMatrixSalaryMode] = useState('exits'); // 'exits' | 'closing' | 'joiners'

  // Sync inline BU dropdown when top BU pill changes
  useEffect(() => {
    setBuFilter(selectedBu || 'all');
  }, [selectedBu]);

  const allRecords = useMemo(() => {
    return Array.isArray(attritionData?.records) ? attritionData.records : [];
  }, [attritionData]);

  // Scope by global Payroll Unit (Overall / MU / TETR)
  const unitRecords = useMemo(() => {
    return allRecords.filter((r) => {
      if (unitKey && unitKey !== 'overall' && r.unitKey && r.unitKey !== unitKey) {
        return false;
      }
      return true;
    });
  }, [allRecords, unitKey]);

  // Dynamic cascading dropdown options (BU -> Dept -> Manager Band -> Manager)
  const filterOptions = useMemo(() => {
    const bus = new Set();
    const depts = new Set();
    const managerBands = new Set();
    const managers = new Set();
    const empTypes = new Set();
    let hasSalaryData = false;
    let hasManagerBandData = false;

    unitRecords.forEach((r) => {
      const mBand = String(r.managerBand || '').trim().toUpperCase();
      if (r.businessUnit && r.businessUnit !== 'Other') bus.add(r.businessUnit);
      if (r.empType && r.empType !== 'Unspecified') empTypes.add(r.empType);
      if (r.salaryBracket) hasSalaryData = true;
      if (mBand) hasManagerBandData = true;

      if (buFilter === 'all' || r.businessUnit === buFilter) {
        if (r.department && r.department !== 'Unspecified') depts.add(r.department);
        if (deptFilter === 'all' || r.department === deptFilter) {
          if (mBand) managerBands.add(mBand);
          if (managerBandFilter === 'all' || mBand === managerBandFilter) {
            if (r.directManager && r.directManager !== 'Unassigned') managers.add(r.directManager);
          }
        }
      }
    });

    const sortedManagerBands = MANAGER_BAND_ORDER.filter((b) => managerBands.has(b)).concat(
      Array.from(managerBands)
        .filter((b) => !MANAGER_BAND_ORDER.includes(b))
        .sort((a, b) => a.localeCompare(b))
    );

    return {
      bus: Array.from(bus).sort((a, b) => a.localeCompare(b)),
      depts: Array.from(depts).sort((a, b) => a.localeCompare(b)),
      managerBands: sortedManagerBands,
      managers: Array.from(managers).sort((a, b) => a.localeCompare(b)),
      empTypes: Array.from(empTypes).sort((a, b) => a.localeCompare(b)),
      hasSalaryData,
      hasManagerBandData,
    };
  }, [unitRecords, buFilter, deptFilter, managerBandFilter]);

  useEffect(() => {
    if (buFilter !== 'all' && !filterOptions.bus.includes(buFilter)) setBuFilter('all');
  }, [buFilter, filterOptions.bus]);

  useEffect(() => {
    if (deptFilter !== 'all' && !filterOptions.depts.includes(deptFilter)) setDeptFilter('all');
  }, [deptFilter, filterOptions.depts]);

  useEffect(() => {
    if (managerBandFilter !== 'all' && !filterOptions.managerBands.includes(managerBandFilter)) {
      setManagerBandFilter('all');
    }
  }, [managerBandFilter, filterOptions.managerBands]);

  useEffect(() => {
    if (managerFilter !== 'all' && !filterOptions.managers.includes(managerFilter)) {
      setManagerFilter('all');
    }
  }, [managerFilter, filterOptions.managers]);

  // Filtered full employee roster (Active + Exited)
  const filteredRoster = useMemo(() => {
    return unitRecords.filter((r) => {
      if (buFilter !== 'all' && r.businessUnit !== buFilter) return false;
      if (deptFilter !== 'all' && r.department !== deptFilter) return false;
      if (managerBandFilter !== 'all') {
        const mBand = String(r.managerBand || '').trim().toUpperCase();
        if (mBand !== managerBandFilter) return false;
      }
      if (managerFilter !== 'all' && r.directManager !== managerFilter) return false;
      if (empTypeFilter !== 'all' && r.empType !== empTypeFilter) return false;
      if (salaryFilter !== 'all' && r.salaryBracket !== salaryFilter) return false;
      return true;
    });
  }, [unitRecords, buFilter, deptFilter, managerBandFilter, managerFilter, empTypeFilter, salaryFilter]);

  const todayYm = useMemo(() => todayIST().slice(0, 7), []);

  // Determine active months for the selected timeline (capped at current month so future empty months don't dilute Avg HC / Annualised)
  const activeMonths = useMemo(() => {
    const seq =
      periodMode === 'fy26_27'
        ? generateMonthSequence('2026-04', '2027-03')
        : periodMode === 'fy25_26'
        ? generateMonthSequence('2025-06', '2026-03')
        : generateMonthSequence('2025-06', '2027-03');

    const pastOrCurrent = seq.filter((ym) => ym <= todayYm);
    return pastOrCurrent.length > 0 ? pastOrCurrent : seq.slice(0, 6);
  }, [periodMode, todayYm]);

  const activeMonthSet = useMemo(() => new Set(activeMonths), [activeMonths]);

  // Visual 3 & Core Engine: Monthly Headcount & Attrition Rate Matrix
  const monthlyMatrix = useMemo(() => {
    const makeBracketMap = () =>
      SALARY_BRACKETS.reduce((acc, b) => {
        acc[b] = 0;
        return acc;
      }, {});

    const bracketLookup = {};
    const normBracketKey = (str) =>
      String(str || '')
        .trim()
        .toLowerCase()
        .replace(/[–—]/g, '-')
        .replace(/\s*-\s*/g, '-')
        .replace(/\s+/g, ' ');

    SALARY_BRACKETS.forEach((b) => {
      bracketLookup[normBracketKey(b)] = b;
    });

    const resolveSalaryBracket = (raw) => {
      if (!raw || raw === '—' || raw === '-') return null;
      return bracketLookup[normBracketKey(raw)] || null;
    };

    if (activeMonths.length === 0) {
      return {
        rows: [],
        ytd: {
          openingHc: 0,
          joiners: 0,
          exits: 0,
          volExits: 0,
          involExits: 0,
          closingHc: 0,
          avgHc: 0,
          attritionPct: 0,
          volPct: 0,
          involPct: 0,
          annualisedPct: 0,
          annVolPct: 0,
          annInvolPct: 0,
          salaryExits: makeBracketMap(),
          salaryJoiners: makeBracketMap(),
          salaryClosing: makeBracketMap(),
          untaggedSalary: { exits: 0, joiners: 0, closing: 0 },
        },
      };
    }

    const startYm = activeMonths[0];

    // Opening HC at start of first month: joined before startYm (or blank DOJ) AND not exited before startYm
    let runningHc = 0;
    const runningSalaryHc = makeBracketMap();
    let untaggedRunning = 0;

    const joinersByYm = {};
    const exitsByYm = {};
    const volByYm = {};
    const involByYm = {};
    const resByYm = {};

    const joinersBySalary = {};
    const exitsBySalary = {};
    const untaggedJoinersByYm = {};
    const untaggedExitsByYm = {};

    activeMonths.forEach((ym) => {
      joinersBySalary[ym] = makeBracketMap();
      exitsBySalary[ym] = makeBracketMap();
      untaggedJoinersByYm[ym] = 0;
      untaggedExitsByYm[ym] = 0;
    });

    filteredRoster.forEach((r) => {
      const bracket = resolveSalaryBracket(r.salaryBracket);
      const joinedBefore = !r.dojYm || r.dojYm < startYm;
      const exitedBefore = Boolean(r.isExited && r.exitYm && r.exitYm < startYm);
      if (joinedBefore && !exitedBefore) {
        runningHc++;
        if (bracket) runningSalaryHc[bracket]++;
        else untaggedRunning++;
      }

      if (r.dojYm && activeMonthSet.has(r.dojYm)) {
        joinersByYm[r.dojYm] = (joinersByYm[r.dojYm] || 0) + 1;
        if (bracket) joinersBySalary[r.dojYm][bracket]++;
        else untaggedJoinersByYm[r.dojYm]++;
      }

      if (r.isExited && r.exitYm && activeMonthSet.has(r.exitYm)) {
        exitsByYm[r.exitYm] = (exitsByYm[r.exitYm] || 0) + 1;
        if (bracket) exitsBySalary[r.exitYm][bracket]++;
        else untaggedExitsByYm[r.exitYm]++;

        if (r.exitType === 'Involuntary') {
          involByYm[r.exitYm] = (involByYm[r.exitYm] || 0) + 1;
        } else {
          volByYm[r.exitYm] = (volByYm[r.exitYm] || 0) + 1;
        }
      }

      if (r.dorYm && activeMonthSet.has(r.dorYm)) {
        resByYm[r.dorYm] = (resByYm[r.dorYm] || 0) + 1;
      }
    });

    let cumExits = 0;
    let cumVol = 0;
    let cumInvol = 0;
    let totalJoiners = 0;
    let sumAvgHc = 0;

    const ytdSalaryExits = makeBracketMap();
    const ytdSalaryJoiners = makeBracketMap();
    let ytdUntaggedExits = 0;
    let ytdUntaggedJoiners = 0;

    const rows = activeMonths.map((ym, idx) => {
      const openingHc = runningHc;
      const joiners = joinersByYm[ym] || 0;
      const exits = exitsByYm[ym] || 0;
      const volExits = volByYm[ym] || 0;
      const involExits = involByYm[ym] || 0;
      const resignations = resByYm[ym] || 0;
      const closingHc = Math.max(0, openingHc + joiners - exits);
      const avgHc = (openingHc + closingHc) / 2;

      const rowSalaryJoiners = joinersBySalary[ym];
      const rowSalaryExits = exitsBySalary[ym];
      const rowSalaryClosing = makeBracketMap();

      SALARY_BRACKETS.forEach((b) => {
        ytdSalaryJoiners[b] += rowSalaryJoiners[b] || 0;
        ytdSalaryExits[b] += rowSalaryExits[b] || 0;
        runningSalaryHc[b] = Math.max(
          0,
          runningSalaryHc[b] + (rowSalaryJoiners[b] || 0) - (rowSalaryExits[b] || 0)
        );
        rowSalaryClosing[b] = runningSalaryHc[b];
      });

      ytdUntaggedJoiners += untaggedJoinersByYm[ym] || 0;
      ytdUntaggedExits += untaggedExitsByYm[ym] || 0;
      untaggedRunning = Math.max(
        0,
        untaggedRunning + (untaggedJoinersByYm[ym] || 0) - (untaggedExitsByYm[ym] || 0)
      );

      runningHc = closingHc;
      totalJoiners += joiners;
      cumExits += exits;
      cumVol += volExits;
      cumInvol += involExits;
      sumAvgHc += avgHc;

      const attritionPct = avgHc > 0 ? (exits / avgHc) * 100 : 0;
      const volPct = avgHc > 0 ? (volExits / avgHc) * 100 : 0;
      const involPct = avgHc > 0 ? (involExits / avgHc) * 100 : 0;

      const annFactor = 12 / (idx + 1);
      const annualisedPct = avgHc > 0 ? (cumExits / avgHc) * annFactor * 100 : 0;
      const annVolPct = avgHc > 0 ? (cumVol / avgHc) * annFactor * 100 : 0;
      const annInvolPct = avgHc > 0 ? (cumInvol / avgHc) * annFactor * 100 : 0;

      return {
        month: ym,
        label: formatYearMonth(ym),
        longLabel: formatMonthLong(ym),
        openingHc,
        joiners,
        exits,
        volExits,
        involExits,
        resignations,
        closingHc,
        avgHc,
        attritionPct,
        volPct,
        involPct,
        annualisedPct,
        annVolPct,
        annInvolPct,
        salaryExits: rowSalaryExits,
        salaryJoiners: rowSalaryJoiners,
        salaryClosing: rowSalaryClosing,
      };
    });

    const ytdOpening = rows.length > 0 ? rows[0].openingHc : 0;
    const ytdClosing = rows.length > 0 ? rows[rows.length - 1].closingHc : 0;
    const ytdAvgHc = rows.length > 0 ? sumAvgHc / rows.length : 0;
    const validAttrRows = rows.filter((r) => r.avgHc > 0);
    const avgAttrPct =
      validAttrRows.length > 0
        ? validAttrRows.reduce((sum, r) => sum + r.attritionPct, 0) / validAttrRows.length
        : 0;
    const avgVolPct =
      validAttrRows.length > 0
        ? validAttrRows.reduce((sum, r) => sum + r.volPct, 0) / validAttrRows.length
        : 0;
    const avgInvolPct =
      validAttrRows.length > 0
        ? validAttrRows.reduce((sum, r) => sum + r.involPct, 0) / validAttrRows.length
        : 0;
    const lastRow = rows[rows.length - 1] || {};

    return {
      rows,
      ytd: {
        openingHc: ytdOpening,
        joiners: totalJoiners,
        exits: cumExits,
        volExits: cumVol,
        involExits: cumInvol,
        closingHc: ytdClosing,
        avgHc: ytdAvgHc,
        attritionPct: avgAttrPct,
        volPct: avgVolPct,
        involPct: avgInvolPct,
        annualisedPct: lastRow.annualisedPct || 0,
        annVolPct: lastRow.annVolPct || 0,
        annInvolPct: lastRow.annInvolPct || 0,
        salaryExits: ytdSalaryExits,
        salaryJoiners: ytdSalaryJoiners,
        salaryClosing: lastRow.salaryClosing || makeBracketMap(),
        untaggedSalary: {
          exits: ytdUntaggedExits,
          joiners: ytdUntaggedJoiners,
          closing: untaggedRunning,
        },
      },
    };
  }, [filteredRoster, activeMonths, activeMonthSet]);

  // Period Exits & Active Employees for KPIs & Distributions
  const periodExits = useMemo(() => {
    return filteredRoster.filter((r) => r.isExited && r.exitYm && activeMonthSet.has(r.exitYm));
  }, [filteredRoster, activeMonthSet]);

  const activeEmployees = useMemo(() => {
    return filteredRoster.filter((r) => r.isActive);
  }, [filteredRoster]);

  // 6 Executive KPIs
  const kpis = useMemo(() => {
    const totalEmployees = filteredRoster.length;
    const activeCount = activeEmployees.length;
    const servingNoticeCount = activeEmployees.filter((r) => r.isServingNotice).length;
    const exitCount = periodExits.length;

    let infantCount = 0;
    let volCount = 0;
    let involCount = 0;
    let exitAgeSum = 0;
    let exitAgeCnt = 0;
    let exitTenureSum = 0;
    let exitTenureCnt = 0;

    periodExits.forEach((r) => {
      if (r.tenureDays !== null && r.tenureDays !== undefined) {
        if (r.tenureDays <= 90) infantCount++;
        exitTenureSum += r.tenureDays;
        exitTenureCnt++;
      }
      if (r.exitType === 'Involuntary') involCount++;
      else volCount++;
      if (r.ageYears !== null && r.ageYears !== undefined && Number.isFinite(r.ageYears)) {
        exitAgeSum += r.ageYears;
        exitAgeCnt++;
      }
    });

    let activeAgeSum = 0;
    let activeAgeCnt = 0;
    let activeTenureSum = 0;
    let activeTenureCnt = 0;

    activeEmployees.forEach((r) => {
      if (r.ageYears !== null && r.ageYears !== undefined && Number.isFinite(r.ageYears)) {
        activeAgeSum += r.ageYears;
        activeAgeCnt++;
      }
      if (r.tenureDays !== null && r.tenureDays !== undefined) {
        activeTenureSum += r.tenureDays;
        activeTenureCnt++;
      }
    });

    const meanAgeActive = activeAgeCnt > 0 ? activeAgeSum / activeAgeCnt : null;
    const meanAgeExited = exitAgeCnt > 0 ? exitAgeSum / exitAgeCnt : null;
    const meanTenureActiveMos = activeTenureCnt > 0 ? activeTenureSum / activeTenureCnt / 30.4375 : null;
    const meanTenureExitedMos = exitTenureCnt > 0 ? exitTenureSum / exitTenureCnt / 30.4375 : null;

    return {
      totalEmployees,
      activeCount,
      activeSharePct: totalEmployees > 0 ? Math.round((activeCount / totalEmployees) * 100) : 0,
      servingNoticeCount,
      exitCount,
      infantCount,
      volCount,
      involCount,
      attritionRatePct: monthlyMatrix.ytd.attritionPct,
      annualisedPct: monthlyMatrix.ytd.annualisedPct,
      volPct: monthlyMatrix.ytd.volPct,
      involPct: monthlyMatrix.ytd.involPct,
      meanAgeActive,
      meanAgeExited,
      meanTenureActiveMos,
      meanTenureExitedMos,
    };
  }, [filteredRoster, activeEmployees, periodExits, monthlyMatrix]);

  // Visual 2: Tenure-at-Exit Distribution
  const tenureDist = useMemo(() => {
    const counts = {};
    periodExits.forEach((r) => {
      counts[r.tenureBucket] = (counts[r.tenureBucket] || 0) + 1;
    });
    const total = Math.max(1, periodExits.length);
    return TENURE_BUCKETS.map((b) => {
      const count = counts[b.key] || 0;
      return {
        ...b,
        count,
        pct: Math.round((count / total) * 1000) / 10,
      };
    });
  }, [periodExits]);

  // Visual 4A: True Attrition Rate % Leaderboard (Dept / BU / Manager / Mgr Band / Band)
  const attritionRateLeaderboard = useMemo(() => {
    const startYm = activeMonths[0] || '';
    const map = {};

    const getKey = (r) => {
      if (rateTab === 'department') return r.department || 'Unspecified';
      if (rateTab === 'businessUnit') return r.businessUnit || 'Other';
      if (rateTab === 'manager') return r.directManager || 'Unassigned';
      if (rateTab === 'managerBand') {
        const mb = String(r.managerBand || '').trim().toUpperCase();
        return mb ? (MANAGER_BAND_LABELS[mb] || mb) : 'Unassigned';
      }
      return r.band && r.band !== '—'
        ? `${r.band}${r.jobLevel && r.jobLevel !== '—' ? ` · ${r.jobLevel}` : ''}`
        : (r.jobLevel && r.jobLevel !== '—' ? r.jobLevel : 'Unspecified');
    };

    filteredRoster.forEach((r) => {
      const key = getKey(r);
      if (!map[key]) {
        map[key] = { label: key, active: 0, opening: 0, closing: 0, exits: 0, infant: 0 };
      }
      if (r.isActive) map[key].active++;

      const joinedBefore = !r.dojYm || (startYm && r.dojYm < startYm);
      const exitedBefore = Boolean(r.isExited && r.exitYm && startYm && r.exitYm < startYm);
      if (joinedBefore && !exitedBefore) map[key].opening++;

      if (r.isExited && r.exitYm && activeMonthSet.has(r.exitYm)) {
        map[key].exits++;
        if (r.tenureDays !== null && r.tenureDays <= 90) map[key].infant++;
      }
    });

    // Compute closing HC & true attrition rate %
    const rows = Object.values(map)
      .map((item) => {
        const avgHc = (item.opening + item.active) / 2;
        const denom = avgHc > 0 ? avgHc : (item.active + item.exits);
        const ratePct = denom > 0 ? (item.exits / denom) * 100 : 0;
        return { ...item, ratePct };
      })
      .filter((item) => item.exits > 0 || item.active > 0);

    rows.sort((a, b) => {
      if (rateSort === 'exits') return b.exits - a.exits || b.ratePct - a.ratePct;
      return b.ratePct - a.ratePct || b.exits - a.exits;
    });

    return rows.slice(0, 10);
  }, [filteredRoster, activeMonths, activeMonthSet, rateTab, rateSort]);

  // Visual 4C-1: Attrition by Salary Bracket (strictly from Attrition tab)
  const salaryDist = useMemo(() => {
    const activeMap = {};
    const exitMap = {};
    let populated = 0;

    filteredRoster.forEach((r) => {
      if (!r.salaryBracket) return;
      populated++;
      if (r.isActive) activeMap[r.salaryBracket] = (activeMap[r.salaryBracket] || 0) + 1;
      if (r.isExited && r.exitYm && activeMonthSet.has(r.exitYm)) {
        exitMap[r.salaryBracket] = (exitMap[r.salaryBracket] || 0) + 1;
      }
    });

    return {
      populated,
      rows: SALARY_BRACKETS.map((b) => {
        const active = activeMap[b] || 0;
        const exits = exitMap[b] || 0;
        const denom = active + exits;
        const ratePct = denom > 0 ? Math.round((exits / denom) * 1000) / 10 : 0;
        return { bracket: b, active, exits, ratePct };
      }),
    };
  }, [filteredRoster, activeMonthSet]);

  // Visual 4C-2: Workforce Demographics Split (Active vs Exited by Age / Gender / Location)
  const demographicsSplit = useMemo(() => {
    const map = {};
    filteredRoster.forEach((r) => {
      const key =
        demoTab === 'age'
          ? (r.ageBand || 'Unknown')
          : demoTab === 'gender'
          ? (r.gender || 'Unspecified')
          : (r.officeLocation || 'Unspecified');

      if (!map[key]) map[key] = { label: key, active: 0, exits: 0 };
      if (r.isActive) map[key].active++;
      if (r.isExited && r.exitYm && activeMonthSet.has(r.exitYm)) map[key].exits++;
    });

    let list = Object.values(map).filter((x) => x.active > 0 || x.exits > 0);
    if (demoTab === 'age') {
      list.sort((a, b) => AGE_BAND_ORDER.indexOf(a.label) - AGE_BAND_ORDER.indexOf(b.label));
    } else {
      list.sort((a, b) => (b.active + b.exits) - (a.active + a.exits));
      list = list.slice(0, 6);
    }

    const maxSeg = Math.max(1, ...list.map((x) => Math.max(x.active, x.exits)));
    return list.map((x) => {
      const denom = x.active + x.exits;
      return {
        ...x,
        activeBarPct: (x.active / maxSeg) * 100,
        exitBarPct: (x.exits / maxSeg) * 100,
        exitRatePct: denom > 0 ? Math.round((x.exits / denom) * 1000) / 10 : 0,
      };
    });
  }, [filteredRoster, activeMonthSet, demoTab]);

  const hasLocalFilter =
    buFilter !== (selectedBu || 'all') ||
    deptFilter !== 'all' ||
    managerBandFilter !== 'all' ||
    managerFilter !== 'all' ||
    empTypeFilter !== 'all' ||
    salaryFilter !== 'all';

  const cardBg = 'rgba(255, 255, 255, 0.03)';
  const subCardBg = 'rgba(15, 23, 42, 0.16)';
  const borderColor = 'rgba(255, 255, 255, 0.1)';
  const rowBorder = '1px solid rgba(255, 255, 255, 0.055)';
  const textColor = '#f1f5f9';
  const mutedColor = '#94a3b8';
  const headerBg = 'rgba(30, 41, 59, 0.78)';

  const trendRows = monthlyMatrix.rows;
  const maxTrendBar = Math.max(
    5,
    ...trendRows.flatMap((m) => [m.joiners, m.exits, m.resignations])
  );

  const periodLabel =
    periodMode === 'fy26_27'
      ? 'FY 2026–27 YTD'
      : periodMode === 'fy25_26'
      ? 'FY 2025–26'
      : 'Jun ’25 – Present';

  const selectStyle = {
    height: '36px',
    padding: '0 10px',
    borderRadius: '8px',
    background: 'rgba(255,255,255,0.06)',
    color: 'inherit',
    border: `1px solid ${borderColor}`,
    fontWeight: 600,
    fontSize: '12px',
    cursor: 'pointer',
  };

  return (
    <section
      className="panel"
      style={{
        marginTop: '20px',
        padding: '22px',
        borderRadius: '14px',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        color: textColor,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        fontFamily: 'var(--font-body), Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <style jsx>{`
        .attr-kpi-grid-6 {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 18px;
        }
        .attr-top-charts {
          display: grid;
          grid-template-columns: minmax(0, 1.7fr) minmax(300px, 1fr);
          gap: 16px;
          margin-bottom: 16px;
        }
        .attr-bottom-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
          gap: 16px;
          margin-top: 16px;
        }
        .attr-hc-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12.5px;
          font-variant-numeric: tabular-nums;
        }
        .attr-hc-table thead th {
          background: ${headerBg};
          color: #94a3b8;
          font-weight: 700;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 10px 12px;
          border-bottom: 1px solid ${borderColor};
          white-space: nowrap;
          text-align: right;
        }
        .attr-hc-table thead th:first-child {
          text-align: left;
        }
        .attr-hc-table tbody td,
        .attr-hc-table tfoot td {
          padding: 9px 12px;
          border-bottom: ${rowBorder};
          white-space: nowrap;
          text-align: right;
        }
        .attr-hc-table tbody td:first-child,
        .attr-hc-table tfoot td:first-child {
          text-align: left;
        }
        .attr-hc-table tbody tr:hover td {
          filter: brightness(1.08);
        }
        @media (max-width: 1280px) {
          .attr-kpi-grid-6 {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }
        @media (max-width: 1024px) {
          .attr-top-charts,
          .attr-bottom-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        @media (max-width: 640px) {
          .attr-kpi-grid-6 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>

      {/* Header & Specified Filters (BU, Department, Manager Band, Manager, Employee Type, Period) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        <div>
          <p className="kicker" style={{ marginBottom: '3px' }}>
            Workforce Headcount &amp; Retention Diagnostics
          </p>
          <h2 style={{ margin: 0, fontSize: '21px', letterSpacing: '-0.02em' }}>
            Attrition &amp; Workforce Analytics
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '12.5px' }}>
            {buFilter === 'all' ? 'All Business Units' : buFilter}
            {deptFilter !== 'all' ? ` · ${deptFilter}` : ''}
            {managerBandFilter !== 'all' ? ` · Mgr Band: ${managerBandFilter}` : ''}
            {managerFilter !== 'all' ? ` · Mgr: ${managerFilter}` : ''}
            {empTypeFilter !== 'all' ? ` · ${empTypeFilter}` : ''} · {periodLabel}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          <select
            value={buFilter}
            onChange={(e) => {
              setBuFilter(e.target.value);
              setDeptFilter('all');
              setManagerBandFilter('all');
              setManagerFilter('all');
            }}
            aria-label="Filter by Business Unit"
            style={selectStyle}
          >
            <option value="all" style={{ background: '#0f172a', color: '#fff' }}>Business Unit: All</option>
            {filterOptions.bus.map((b) => (
              <option key={b} value={b} style={{ background: '#0f172a', color: '#fff' }}>{b}</option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setManagerBandFilter('all');
              setManagerFilter('all');
            }}
            aria-label="Filter by Department"
            style={selectStyle}
          >
            <option value="all" style={{ background: '#0f172a', color: '#fff' }}>Department: All</option>
            {filterOptions.depts.map((d) => (
              <option key={d} value={d} style={{ background: '#0f172a', color: '#fff' }}>{d}</option>
            ))}
          </select>

          <select
            value={managerBandFilter}
            onChange={(e) => {
              setManagerBandFilter(e.target.value);
              setManagerFilter('all');
            }}
            aria-label="Filter by Manager Band"
            style={{
              ...selectStyle,
              border:
                managerBandFilter !== 'all'
                  ? '1px solid rgba(16, 185, 129, 0.7)'
                  : selectStyle.border,
              background:
                managerBandFilter !== 'all'
                  ? 'rgba(16, 185, 129, 0.14)'
                  : selectStyle.background,
              color: managerBandFilter !== 'all' ? '#6ee7b7' : selectStyle.color,
            }}
          >
            <option value="all" style={{ background: '#0f172a', color: '#fff' }}>
              Manager Band: All
            </option>
            {filterOptions.managerBands.map((band) => (
              <option key={band} value={band} style={{ background: '#0f172a', color: '#fff' }}>
                {MANAGER_BAND_LABELS[band] || band}
              </option>
            ))}
          </select>

          <select
            value={managerFilter}
            onChange={(e) => setManagerFilter(e.target.value)}
            aria-label="Filter by Manager"
            style={selectStyle}
          >
            <option value="all" style={{ background: '#0f172a', color: '#fff' }}>
              {managerBandFilter !== 'all' ? `${managerBandFilter} Manager: All` : 'Manager: All'}
            </option>
            {filterOptions.managers.map((m) => (
              <option key={m} value={m} style={{ background: '#0f172a', color: '#fff' }}>{m}</option>
            ))}
          </select>

          <select
            value={empTypeFilter}
            onChange={(e) => setEmpTypeFilter(e.target.value)}
            aria-label="Filter by Employee Type"
            style={selectStyle}
          >
            <option value="all" style={{ background: '#0f172a', color: '#fff' }}>Emp Type: All</option>
            {filterOptions.empTypes.map((t) => (
              <option key={t} value={t} style={{ background: '#0f172a', color: '#fff' }}>{t}</option>
            ))}
          </select>

          <select
            value={periodMode}
            onChange={(e) => setPeriodMode(e.target.value)}
            aria-label="Select Attrition Period"
            style={{
              ...selectStyle,
              border: '1px solid rgba(234, 179, 8, 0.5)',
            }}
          >
            <option value="fy26_27" style={{ background: '#0f172a', color: '#fff' }}>
              FY 2026–27 (Apr ’26 – Mar ’27)
            </option>
            <option value="fy25_26" style={{ background: '#0f172a', color: '#fff' }}>
              FY 2025–26 (Jun ’25 – Mar ’26)
            </option>
            <option value="all_from_jun25" style={{ background: '#0f172a', color: '#fff' }}>
              All Months (Jun ’25 – Mar ’27)
            </option>
          </select>

          {filterOptions.hasSalaryData && (
            <select
              value={salaryFilter}
              onChange={(e) => setSalaryFilter(e.target.value)}
              aria-label="Filter by Salary Bracket"
              style={selectStyle}
            >
              <option value="all" style={{ background: '#0f172a', color: '#fff' }}>Salary Bracket: All</option>
              {SALARY_BRACKETS.map((b) => (
                <option key={b} value={b} style={{ background: '#0f172a', color: '#fff' }}>{b}</option>
              ))}
            </select>
          )}

          {hasLocalFilter && (
            <button
              type="button"
              onClick={() => {
                setBuFilter(selectedBu || 'all');
                setDeptFilter('all');
                setManagerBandFilter('all');
                setManagerFilter('all');
                setEmpTypeFilter('all');
                setSalaryFilter('all');
              }}
              style={{
                height: '36px',
                padding: '0 10px',
                borderRadius: '8px',
                background: 'rgba(248, 113, 113, 0.14)',
                border: '1px solid rgba(248, 113, 113, 0.4)',
                color: '#fca5a5',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {allRecords.length === 0 ? (
        <div
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            borderRadius: '12px',
            background: subCardBg,
            border: `1px dashed ${borderColor}`,
          }}
        >
          <h3 style={{ margin: '0 0 8px', fontSize: '16px' }}>No Employee Master / Attrition Data Published Yet</h3>
          <p style={{ margin: 0, fontSize: '13px', color: mutedColor }}>
            Populate the <code>Attrition</code> tab in your <strong>TA data</strong> Google Sheet and run{' '}
            <strong>TA Dashboard → Publish now</strong> to load this view.
          </p>
        </div>
      ) : (
        <>
          {/* 6 Executive KPI Cards */}
          <div className="attr-kpi-grid-6">
            <div style={{ padding: '14px 16px', borderRadius: '12px', background: subCardBg, border: `1px solid ${borderColor}`, borderTop: '2px solid #94a3b8' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
                Total Employees
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
                <CountUpNum value={kpis.totalEmployees} />
              </div>
              <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '4px' }}>
                Full roster in selected filters
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: '12px', background: subCardBg, border: '1px solid rgba(16, 185, 129, 0.35)', borderTop: '2px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
                  Active Employees
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.16)', color: '#34d399' }}>
                  {kpis.activeSharePct}%
                </span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#34d399', fontVariantNumeric: 'tabular-nums' }}>
                <CountUpNum value={kpis.activeCount} />
              </div>
              <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '4px' }}>
                {kpis.servingNoticeCount > 0 ? `${fmt(kpis.servingNoticeCount)} serving notice` : 'Currently active workforce'}
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: '12px', background: subCardBg, border: '1px solid rgba(248, 113, 113, 0.35)', borderTop: '2px solid #f87171' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
                  Attrition Count
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '999px', background: 'rgba(248, 113, 113, 0.15)', color: '#fca5a5' }}>
                  {fmt(kpis.infantCount)} ≤90d
                </span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#f87171', fontVariantNumeric: 'tabular-nums' }}>
                <CountUpNum value={kpis.exitCount} />
              </div>
              <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '4px' }}>
                {fmt(kpis.volCount)} Vol · {fmt(kpis.involCount)} Invol
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: '12px', background: subCardBg, border: '1px solid rgba(234, 179, 8, 0.38)', borderTop: '2px solid #eab308' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
                  Attrition Rate %
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '999px', background: 'rgba(234, 179, 8, 0.16)', color: '#fde047' }}>
                  Ann. {Math.round(kpis.annualisedPct)}%
                </span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#fde047', fontVariantNumeric: 'tabular-nums' }}>
                <CountUpNum value={kpis.attritionRatePct} decimals={1} suffix="%" />
              </div>
              <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '4px' }}>
                Vol {kpis.volPct.toFixed(1)}% · Invol {kpis.involPct.toFixed(1)}%
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: '12px', background: subCardBg, border: '1px solid rgba(56, 189, 248, 0.32)', borderTop: '2px solid #38bdf8' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
                Mean Age (Active)
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#38bdf8', fontVariantNumeric: 'tabular-nums' }}>
                {kpis.meanAgeActive !== null ? <CountUpNum value={kpis.meanAgeActive} decimals={1} suffix=" yrs" /> : '—'}
              </div>
              <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '4px' }}>
                Exited Mean: <strong>{kpis.meanAgeExited !== null ? `${kpis.meanAgeExited.toFixed(1)} yrs` : '—'}</strong>
              </div>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: '12px', background: subCardBg, border: '1px solid rgba(167, 139, 250, 0.35)', borderTop: '2px solid #a78bfa' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: mutedColor }}>
                Mean Tenure (Active)
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#c4b5fd', fontVariantNumeric: 'tabular-nums' }}>
                {kpis.meanTenureActiveMos !== null ? <CountUpNum value={kpis.meanTenureActiveMos} decimals={1} suffix=" mos" /> : '—'}
              </div>
              <div style={{ fontSize: '11.5px', color: mutedColor, marginTop: '4px' }}>
                Exited Mean: <strong>{kpis.meanTenureExitedMos !== null ? `${kpis.meanTenureExitedMos.toFixed(1)} mos` : '—'}</strong>
              </div>
            </div>
          </div>

          {/* Row 1: Visual 1 (MoM Joinings vs Exits & Resignations) + Visual 2 (Tenure-at-Exit Distribution) */}
          <div className="attr-top-charts">
            <div style={{ borderRadius: '12px', background: subCardBg, border: `1px solid ${borderColor}`, padding: '16px 18px', minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>MoM Joinings vs. Exits &amp; Resignations</h3>
                  <span style={{ fontSize: '11.5px', color: mutedColor }}>
                    Synced with active BU, Department, Manager Band, Manager &amp; Employee Type filters
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11.5px', fontWeight: 600 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#38bdf8' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: '#38bdf8' }} />
                    Joiners
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#f87171' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: '#f87171' }} />
                    Exits
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#facc15' }}>
                    <span style={{ width: '10px', height: '2px', borderTop: '2px dashed #facc15' }} />
                    Resignations
                  </span>
                </div>
              </div>

              {hoveredMonthIdx !== null && trendRows[hoveredMonthIdx] && (
                <div style={{ fontSize: '11.5px', marginBottom: '6px', color: '#cbd5e1' }}>
                  <strong>{trendRows[hoveredMonthIdx].longLabel}</strong> · Joiners:{' '}
                  <strong style={{ color: '#38bdf8' }}>{fmt(trendRows[hoveredMonthIdx].joiners)}</strong> · Exits:{' '}
                  <strong style={{ color: '#f87171' }}>{fmt(trendRows[hoveredMonthIdx].exits)}</strong> · Resignations:{' '}
                  <strong style={{ color: '#facc15' }}>{fmt(trendRows[hoveredMonthIdx].resignations)}</strong> · Closing HC:{' '}
                  <strong style={{ color: '#34d399' }}>{fmt(trendRows[hoveredMonthIdx].closingHc)}</strong>
                </div>
              )}

              <div style={{ width: '100%', overflowX: 'auto' }}>
                {(() => {
                  const svgW = Math.max(600, trendRows.length * 76);
                  const svgH = 225;
                  const padL = 36;
                  const padR = 16;
                  const padT = 22;
                  const padB = 34;
                  const plotW = svgW - padL - padR;
                  const plotH = svgH - padT - padB;
                  const colW = plotW / Math.max(1, trendRows.length);
                  const barW = Math.min(22, colW * 0.34);
                  const yPos = (v) => padT + plotH - (v / maxTrendBar) * plotH;

                  const resPts = trendRows.map((m, idx) => ({
                    x: padL + idx * colW + colW / 2,
                    y: yPos(m.resignations),
                    month: m.month,
                  }));
                  const resPath = resPts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                    .join(' ');

                  return (
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      style={{ width: '100%', minWidth: `${svgW}px`, height: '225px', display: 'block' }}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                        const val = Math.round(maxTrendBar * t);
                        const y = yPos(val);
                        return (
                          <g key={t}>
                            <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
                            <text x={padL - 6} y={y + 3} textAnchor="end" fill={mutedColor} fontSize="10">{val}</text>
                          </g>
                        );
                      })}

                      {trendRows.map((m, idx) => {
                        const cx = padL + idx * colW + colW / 2;
                        const jY = yPos(m.joiners);
                        const eY = yPos(m.exits);

                        return (
                          <g key={m.month} onMouseEnter={() => setHoveredMonthIdx(idx)}>
                            <rect
                              x={cx - barW - 2}
                              y={jY}
                              width={barW}
                              height={Math.max(0, padT + plotH - jY)}
                              rx="3"
                              fill="rgba(56, 189, 248, 0.78)"
                            />
                            {m.joiners > 0 && (
                              <text x={cx - barW / 2 - 2} y={Math.max(12, jY - 4)} textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="700">
                                {m.joiners}
                              </text>
                            )}
                            <rect
                              x={cx + 2}
                              y={eY}
                              width={barW}
                              height={Math.max(0, padT + plotH - eY)}
                              rx="3"
                              fill="rgba(248, 113, 113, 0.85)"
                            />
                            {m.exits > 0 && (
                              <text x={cx + barW / 2 + 2} y={Math.max(12, eY - 4)} textAnchor="middle" fill="#fca5a5" fontSize="9.5" fontWeight="700">
                                {m.exits}
                              </text>
                            )}
                            <text x={cx} y={svgH - 12} textAnchor="middle" fill={mutedColor} fontSize="10.5" fontWeight="500">
                              {m.label}
                            </text>
                          </g>
                        );
                      })}

                      {resPts.length > 1 && (
                        <path d={resPath} fill="none" stroke="#facc15" strokeWidth="2" strokeDasharray="4 3" />
                      )}
                      {resPts.map((p) => (
                        <circle key={`res-${p.month}`} cx={p.x} cy={p.y} r="3.5" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
                      ))}
                    </svg>
                  );
                })()}
              </div>
            </div>

            {/* Visual 2: Tenure-at-Exit Distribution */}
            <div style={{ borderRadius: '12px', background: subCardBg, border: `1px solid ${borderColor}`, padding: '16px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Tenure-at-Exit Distribution</h3>
                    <span style={{ fontSize: '11.5px', color: mutedColor }}>Early attrition risk bands ({fmt(periodExits.length)} exits)</span>
                  </div>
                  <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, background: 'rgba(248, 113, 113, 0.15)', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.35)' }}>
                    ≤90d: {periodExits.length > 0 ? ((kpis.infantCount / periodExits.length) * 100).toFixed(1) : '0.0'}%
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                  {tenureDist.map((b) => (
                    <div key={b.key}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ color: '#cbd5e1', fontWeight: 600 }}>{b.label}</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                          <strong style={{ color: b.color }}>{fmt(b.count)}</strong>{' '}
                          <span style={{ color: mutedColor, fontSize: '11px' }}>({b.pct}%)</span>
                        </span>
                      </div>
                      <div style={{ width: '100%', height: '7px', borderRadius: '999px', background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, b.pct)}%`, height: '100%', borderRadius: '999px', background: b.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Visual 3 — Monthly Headcount & Attrition Rate Matrix */}
          {(() => {
            const salaryField =
              matrixSalaryMode === 'closing'
                ? 'salaryClosing'
                : matrixSalaryMode === 'joiners'
                ? 'salaryJoiners'
                : 'salaryExits';
            const salaryGroupTitle =
              matrixSalaryMode === 'closing'
                ? 'Closing HC by Salary Bracket (Count)'
                : matrixSalaryMode === 'joiners'
                ? 'Joiners by Salary Bracket (Count)'
                : 'Exits by Salary Bracket (Count)';
            const untaggedCount =
              monthlyMatrix.ytd.untaggedSalary?.[matrixSalaryMode] || 0;
            const ytdSalaryMap = monthlyMatrix.ytd[salaryField] || {};
            const attrVals = monthlyMatrix.rows.map((r) => r.attritionPct);
            const minAttr = attrVals.length > 0 ? Math.min(...attrVals) : 0;
            const maxAttr = attrVals.length > 0 ? Math.max(...attrVals) : 0;

            return (
              <div
                data-motion="reveal"
                style={{
                  borderRadius: '12px',
                  background: subCardBg,
                  border: `1px solid ${borderColor}`,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '13px 18px',
                    borderBottom: `1px solid ${borderColor}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                    background: 'rgba(255,255,255,0.02)',
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
                      Monthly Headcount &amp; Attrition Rate Matrix
                    </h3>
                    <span style={{ fontSize: '11.5px', color: mutedColor }}>
                      Closing HC = Opening HC + Joiners − Exits · Attrition % = Exits ÷ Avg HC
                      {untaggedCount > 0 ? ` · ${fmt(untaggedCount)} untagged in Salary Bracket` : ''}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        padding: '2px',
                        borderRadius: '7px',
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(167, 139, 250, 0.25)',
                        gap: '2px',
                      }}
                    >
                      {[
                        { id: 'exits', label: 'Exits' },
                        { id: 'closing', label: 'Closing HC' },
                        { id: 'joiners', label: 'Joiners' },
                      ].map((mode) => {
                        const active = matrixSalaryMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setMatrixSalaryMode(mode.id)}
                            style={{
                              border: 'none',
                              borderRadius: '5px',
                              padding: '3px 9px',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: active ? '#7c3aed' : 'transparent',
                              color: active ? '#ffffff' : mutedColor,
                            }}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                    <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#38bdf8' }}>
                      {periodLabel}
                    </span>
                  </div>
                </div>

                <div className="table-scroll" style={{ width: '100%', overflowX: 'auto' }}>
                  <table className="attr-hc-table" style={{ minWidth: '1160px' }}>
                    <thead>
                      <tr>
                        <th
                          rowSpan={2}
                          style={{
                            paddingLeft: '18px',
                            textAlign: 'left',
                            position: 'sticky',
                            left: 0,
                            zIndex: 3,
                            background: '#162033',
                            verticalAlign: 'bottom',
                          }}
                        >
                          Month
                        </th>
                        <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Opening HC</th>
                        <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Joiners</th>
                        <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Exits</th>
                        <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Closing HC</th>
                        <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Avg HC</th>
                        <th
                          rowSpan={2}
                          style={{
                            verticalAlign: 'bottom',
                            borderRight: '1px solid rgba(167, 139, 250, 0.3)',
                          }}
                        >
                          Attrition %
                        </th>
                        <th
                          colSpan={SALARY_BRACKETS.length}
                          style={{
                            textAlign: 'center',
                            color: '#c4b5fd',
                            background: 'rgba(139, 92, 246, 0.14)',
                            borderBottom: '1px solid rgba(167, 139, 250, 0.25)',
                            padding: '6px 12px',
                            fontSize: '10.5px',
                            letterSpacing: '0.06em',
                          }}
                        >
                          {salaryGroupTitle}
                        </th>
                      </tr>
                      <tr>
                        {SALARY_BRACKETS.map((b, idx) => (
                          <th
                            key={b}
                            style={{
                              textAlign: 'right',
                              paddingRight: idx === SALARY_BRACKETS.length - 1 ? '18px' : '12px',
                              paddingTop: '6px',
                              paddingBottom: '8px',
                              fontSize: '10.5px',
                              color: '#ddd6fe',
                              background: 'rgba(139, 92, 246, 0.08)',
                            }}
                          >
                            {b}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyMatrix.rows.map((row) => {
                        const attrHeat = getMonthlyAttrHeatStyle(row.attritionPct, minAttr, maxAttr);
                        const rowSalaryMap = row[salaryField] || {};
                        return (
                          <tr key={row.month}>
                            <td
                              style={{
                                paddingLeft: '18px',
                                fontWeight: 600,
                                color: '#f8fafc',
                                position: 'sticky',
                                left: 0,
                                zIndex: 2,
                                background: '#0f172a',
                              }}
                            >
                              {row.longLabel}
                            </td>
                            <td>{fmt(row.openingHc)}</td>
                            <td style={{ color: '#38bdf8', fontWeight: 600 }}>{fmt(row.joiners)}</td>
                            <td style={{ color: row.exits > 0 ? '#fca5a5' : mutedColor, fontWeight: 600 }}>
                              {fmt(row.exits)}
                            </td>
                            <td style={{ fontWeight: 600 }}>{fmt(row.closingHc)}</td>
                            <td style={{ color: mutedColor }}>{formatHcNum(row.avgHc)}</td>
                            <td
                              style={{
                                background: attrHeat.bg,
                                color: attrHeat.color,
                                fontWeight: 700,
                                borderRight: '1px solid rgba(167, 139, 250, 0.25)',
                              }}
                            >
                              {row.attritionPct.toFixed(1)}%
                            </td>
                            {SALARY_BRACKETS.map((b, idx) => {
                              const count = rowSalaryMap[b] || 0;
                              return (
                                <td
                                  key={b}
                                  style={{
                                    paddingRight: idx === SALARY_BRACKETS.length - 1 ? '18px' : '12px',
                                    color: count > 0 ? '#e9d5ff' : mutedColor,
                                    opacity: count > 0 ? 1 : 0.4,
                                    fontWeight: count > 0 ? 600 : 400,
                                    background: count > 0 ? 'rgba(139, 92, 246, 0.05)' : 'transparent',
                                  }}
                                >
                                  {fmt(count)}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr
                        style={{
                          background: 'rgba(30, 41, 59, 0.85)',
                          fontWeight: 800,
                          borderTop: `1.5px solid ${borderColor}`,
                        }}
                      >
                        <td
                          style={{
                            paddingLeft: '18px',
                            color: '#f8fafc',
                            position: 'sticky',
                            left: 0,
                            zIndex: 2,
                            background: '#1e293b',
                          }}
                        >
                          YTD
                        </td>
                        <td>{fmt(monthlyMatrix.ytd.openingHc)}</td>
                        <td style={{ color: '#38bdf8' }}>{fmt(monthlyMatrix.ytd.joiners)}</td>
                        <td style={{ color: '#f87171' }}>{fmt(monthlyMatrix.ytd.exits)}</td>
                        <td style={{ color: '#34d399' }}>{fmt(monthlyMatrix.ytd.closingHc)}</td>
                        <td>{monthlyMatrix.ytd.avgHc.toFixed(1)}</td>
                        <td
                          style={{
                            color: '#fde047',
                            borderRight: '1px solid rgba(167, 139, 250, 0.25)',
                          }}
                        >
                          {monthlyMatrix.ytd.attritionPct.toFixed(1)}%
                        </td>
                        {SALARY_BRACKETS.map((b, idx) => (
                          <td
                            key={b}
                            style={{
                              paddingRight: idx === SALARY_BRACKETS.length - 1 ? '18px' : '12px',
                              color: '#c4b5fd',
                              background: 'rgba(139, 92, 246, 0.1)',
                            }}
                          >
                            {fmt(ytdSalaryMap[b] || 0)}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* Row 3: Visual 4A (True Attrition Rate % Leaderboard) + Visual 4C (Salary Bracket + Active vs Exited Demographics) */}
          <div className="attr-bottom-grid">
            {/* Visual 4A: True Attrition Rate % Leaderboard */}
            <div style={{ borderRadius: '12px', background: subCardBg, border: `1px solid ${borderColor}`, padding: '16px 18px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Attrition Rate % Leaderboard</h3>
                  <span style={{ fontSize: '11.5px', color: mutedColor }}>
                    True exit rate relative to Active Headcount
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', padding: '2px', borderRadius: '7px', background: 'rgba(255,255,255,0.05)', gap: '2px' }}>
                    {[
                      { id: 'department', label: 'Dept' },
                      { id: 'businessUnit', label: 'BU' },
                      { id: 'manager', label: 'Manager' },
                      { id: 'managerBand', label: 'Mgr Band' },
                      { id: 'band', label: 'Band' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setRateTab(t.id)}
                        style={{
                          border: 'none',
                          borderRadius: '5px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: rateTab === t.id ? '#059669' : 'transparent',
                          color: rateTab === t.id ? '#ffffff' : mutedColor,
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setRateSort((s) => (s === 'rate' ? 'exits' : 'rate'))}
                    style={{
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: `1px solid ${borderColor}`,
                      background: 'rgba(255,255,255,0.04)',
                      color: '#38bdf8',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Sort: {rateSort === 'rate' ? 'Rate %' : 'Exits'}
                  </button>
                </div>
              </div>

              {attritionRateLeaderboard.length === 0 ? (
                <p style={{ color: mutedColor, fontSize: '12.5px', margin: '18px 0' }}>No records for this selection.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.35fr) 62px 58px 56px 96px',
                      gap: '8px',
                      padding: '0 8px 4px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: mutedColor,
                      borderBottom: rowBorder,
                    }}
                  >
                    <span>Group</span>
                    <span style={{ textAlign: 'right' }}>Active</span>
                    <span style={{ textAlign: 'right' }}>Exits</span>
                    <span style={{ textAlign: 'right' }}>≤90d</span>
                    <span style={{ textAlign: 'right' }}>Attr. Rate</span>
                  </div>
                  {attritionRateLeaderboard.map((row) => {
                    const rateColor =
                      row.ratePct >= 40 ? '#f87171' : row.ratePct >= 20 ? '#fbbf24' : '#34d399';
                    return (
                      <div
                        key={row.label}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1.35fr) 62px 58px 56px 96px',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '7px 8px',
                          borderRadius: '7px',
                          background: 'rgba(255,255,255,0.025)',
                          border: '1px solid rgba(255,255,255,0.045)',
                          fontSize: '12px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {row.label}
                        </span>
                        <span style={{ textAlign: 'right', color: '#38bdf8', fontWeight: 600 }}>{fmt(row.active)}</span>
                        <span style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(row.exits)}</span>
                        <span style={{ textAlign: 'right', color: row.infant > 0 ? '#fca5a5' : mutedColor, fontSize: '11.5px' }}>
                          {fmt(row.infant)}
                        </span>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
                          <strong style={{ color: rateColor }}>{row.ratePct.toFixed(1)}%</strong>
                          <div style={{ width: '68px', height: '4px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, row.ratePct)}%`, height: '100%', background: rateColor }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Visual 4C: Stacked Salary Bracket + Active vs Exited Demographics */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Salary Bracket Card */}
              <div style={{ borderRadius: '12px', background: subCardBg, border: `1px solid ${borderColor}`, padding: '16px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Attrition by Salary Bracket</h3>
                    <span style={{ fontSize: '11.5px', color: mutedColor }}>
                      Sourced directly from <code>Salary Bracket</code> in the Attrition tab
                    </span>
                  </div>
                  {salaryDist.populated > 0 && (
                    <span style={{ fontSize: '11px', color: '#a78bfa', fontWeight: 600 }}>
                      {fmt(salaryDist.populated)} tagged
                    </span>
                  )}
                </div>

                {salaryDist.populated === 0 ? (
                  <div
                    style={{
                      padding: '18px 14px',
                      borderRadius: '9px',
                      background: 'rgba(255,255,255,0.02)',
                      border: `1px dashed ${borderColor}`,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#cbd5e1', marginBottom: '4px' }}>
                      Salary Bracket Data Not Populated Yet
                    </div>
                    <div style={{ fontSize: '11px', color: mutedColor, lineHeight: 1.5 }}>
                      Add values (<code>Up to 12 LPA</code> through <code>80+ LPA</code>) in the{' '}
                      <code>Salary Bracket</code> column and publish to unlock Active HC vs. Exit Rate per band.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {salaryDist.rows.map((item) => (
                      <div key={item.bracket}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px', fontVariantNumeric: 'tabular-nums' }}>
                          <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{item.bracket}</span>
                          <span>
                            <span style={{ color: '#38bdf8' }}>{fmt(item.active)} active</span> ·{' '}
                            <strong style={{ color: '#f87171' }}>{fmt(item.exits)} exits</strong>{' '}
                            <span style={{ color: '#c4b5fd', fontWeight: 700 }}>({item.ratePct}%)</span>
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '6px', borderRadius: '999px', background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, item.ratePct)}%`, height: '100%', borderRadius: '999px', background: '#a78bfa' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active vs Exited Demographics Split */}
              <div style={{ borderRadius: '12px', background: subCardBg, border: `1px solid ${borderColor}`, padding: '16px 18px', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Workforce Demographics Split</h3>
                    <span style={{ fontSize: '11.5px', color: mutedColor }}>Cyan = Active HC · Coral = Period Exits</span>
                  </div>
                  <div style={{ display: 'inline-flex', padding: '2px', borderRadius: '7px', background: 'rgba(255,255,255,0.05)', gap: '2px' }}>
                    {[
                      { id: 'age', label: 'Age Band' },
                      { id: 'gender', label: 'Gender' },
                      { id: 'location', label: 'Location' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDemoTab(t.id)}
                        style={{
                          border: 'none',
                          borderRadius: '5px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: demoTab === t.id ? '#0284c7' : 'transparent',
                          color: demoTab === t.id ? '#ffffff' : mutedColor,
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {demographicsSplit.map((seg) => (
                    <div key={seg.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontVariantNumeric: 'tabular-nums' }}>
                        <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{seg.label}</span>
                        <span style={{ fontSize: '11.5px', color: mutedColor }}>
                          Active <strong style={{ color: '#38bdf8' }}>{fmt(seg.active)}</strong> · Exits{' '}
                          <strong style={{ color: '#f87171' }}>{fmt(seg.exits)}</strong> ({seg.exitRatePct}%)
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <div style={{ width: '100%', height: '5px', borderRadius: '999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, seg.activeBarPct)}%`, height: '100%', background: '#38bdf8' }} />
                        </div>
                        <div style={{ width: '100%', height: '5px', borderRadius: '999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, seg.exitBarPct)}%`, height: '100%', background: '#f87171' }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/* ---------- Authenticated Motion Wrapper (Mounts after AccessGate verifies) ---------- */

function MotionShell({ deps, children }) {
  const shellRef = useRef(null);
  useFluidCinematicMotion(shellRef, deps);
  return (
    <div ref={shellRef} className="page">
      {children}
    </div>
  );
}

/* ---------- Main Dashboard ---------- */

export default function Dashboard({ unitKey = 'overall' }) {
  const initialKey = UNIT_META[unitKey] ? unitKey : 'overall';
  const [activeUnit, setActiveUnit] = useState(initialKey);
  const [datasets, setDatasets] = useState({ mu: null, tetr: null });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [bu, setBu] = useState('all');
  const [selectedHm, setSelectedHm] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [showPositionsSplitModal, setShowPositionsSplitModal] = useState(false);
  const [showPendingHealthModal, setShowPendingHealthModal] = useState(false);
  const [showCvLess5Modal, setShowCvLess5Modal] = useState(false);
  const [showCurrentAttritionModal, setShowCurrentAttritionModal] = useState(false);
  const [showQuickSearch, setShowQuickSearch] = useState(false);

  // Global Ctrl+K / Cmd+K Quick Search Shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowQuickSearch((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Zero-Reflow Glass Cursor Glow on KPI Cards
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    let lastCard = null;
    let lastEvt = null;

    const updateGlow = () => {
      rafId = 0;
      if (!lastCard || !lastEvt) return;
      const rect = lastCard.getBoundingClientRect();
      lastCard.style.setProperty('--mx', `${lastEvt.clientX - rect.left}px`);
      lastCard.style.setProperty('--my', `${lastEvt.clientY - rect.top}px`);
    };

    const onPointerMove = (e) => {
      const card = e.target?.closest?.('.opt6-kpi-card');
      if (!card) return;
      lastCard = card;
      lastEvt = e;
      if (!rafId) rafId = requestAnimationFrame(updateGlow);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const renderBuNum = (val, style) => {
    const n = Number(val) || 0;
    if (n === 0) return <span className="bu-zero">0</span>;
    return <span style={style}>{fmt(n)}</span>;
  };
  const [mainSectionTab, setMainSectionTab] = useState('reports');
  const lastStamp = useRef('');

  const openJobModal = useCallback((job, metricType) => {
    const candidates = (job.candidates || []).map((c) => ({
      ...c,
      jobId: job.jobId,
      role: job.role,
      jobDepartment: job.department,
      businessUnit: job.businessUnit,
    }));
    setModalData({
      title: `${job.jobId} — ${job.role || 'Role'} (${job.department || 'Department'})`,
      subtitle: job.businessUnit,
      candidates,
      metricType,
    });
  }, []);

  const openBuModal = useCallback((buLabel, unitJobs, metricType) => {
    const buJobs = (unitJobs || []).filter(
      (j) => j.businessUnit === buLabel && (selectedHm === 'all' || norm(j.hiringManager) === norm(selectedHm))
    );
    const candidates = buJobs.flatMap((j) =>
      (j.candidates || []).map((c) => ({
        ...c,
        jobId: j.jobId,
        role: j.role,
        jobDepartment: j.department,
        businessUnit: j.businessUnit,
      }))
    );
    setModalData({
      title: `${buLabel} — All ${METRIC_LABELS[metricType]} Candidates`,
      subtitle: selectedHm === 'all' ? buLabel : `${buLabel} · HM: ${selectedHm}`,
      candidates,
      metricType,
    });
  }, [selectedHm]);

  const openMomModal = useCallback((monthLabel, candidates, metricType) => {
    setModalData({
      title: `${monthLabel} — ${METRIC_LABELS[metricType]}`,
      subtitle: bu === 'all' ? 'All Business Units' : bu,
      candidates: candidates || [],
      metricType,
    });
  }, [bu]);

  const handleSelectUnit = (key) => {
    setActiveUnit(key);
    setBu('all');
    setShowAll(false);
    if (typeof window !== 'undefined') {
      const targetPath = key === 'overall' ? '/' : `/${key}/`;
      window.history.replaceState(null, '', targetPath);
    }
  };

  const load = useCallback(async (refresh) => {
    setRefreshing(true);
    setNotice('');
    try {
      const t = Date.now();
      let resMu, resTetr;
      try {
        [resMu, resTetr] = await Promise.all([
          fetch(`/data/mu.json?t=${t}`, { cache: 'no-store' }),
          fetch(`/data/tetr.json?t=${t}`, { cache: 'no-store' }),
        ]);
      } catch {
        throw new Error('Could not load the data. Check your internet connection and try again.');
      }

      if (resMu.status === 404 && resTetr.status === 404) {
        throw new Error('No data has been published yet. In the TA data sheet, choose TA Dashboard > Publish now.');
      }
      if (!resMu.ok || !resTetr.ok) {
        throw new Error('Could not load the data. Try again in a minute.');
      }

      let muJson, tetrJson;
      try {
        [muJson, tetrJson] = await Promise.all([resMu.json(), resTetr.json()]);
      } catch {
        throw new Error('The data files could not be read. Publish again from the TA data sheet.');
      }

      setDatasets({ mu: muJson, tetr: tetrJson });
      setError('');

      const newestStamp = [muJson.fetchedAt, tetrJson.fetchedAt].sort().pop() || '';
      if (refresh && lastStamp.current === newestStamp) {
        setNotice('You already have the latest published data. New numbers appear after the sheet is published.');
      }
      lastStamp.current = newestStamp;
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const data = useMemo(() => {
    const { mu, tetr } = datasets;
    if (!mu || !tetr) return null;
    if (activeUnit === 'mu') return mu;
    if (activeUnit === 'tetr') return tetr;

    return {
      fetchedAt: [mu.fetchedAt, tetr.fetchedAt].sort().pop(),
      source: mu.source === 'mock' || tetr.source === 'mock' ? 'mock' : 'sheet',
      businessUnits: [
        ...(mu.businessUnits || []).map((b) => ({ ...b, unitKey: 'mu', unitLabel: 'Masters’ Union' })),
        ...(tetr.businessUnits || []).map((b) => ({ ...b, unitKey: 'tetr', unitLabel: 'TETR' })),
      ],
      jobs: [
        ...(mu.jobs || []).map((j) => ({ ...j, unitKey: 'mu', unitLabel: 'Masters’ Union' })),
        ...(tetr.jobs || []).map((j) => ({ ...j, unitKey: 'tetr', unitLabel: 'TETR' })),
      ],
      momSeries: mergeMomSeries(mu.momSeries, tetr.momSeries),
      funnelAnalytics: mergeFunnelAnalytics(mu.funnelAnalytics, tetr.funnelAnalytics),
      costAnalytics: {
        ...(mu.costAnalyticsOverall || mu.costAnalytics || {}),
        byMonth:
          (mu.costAnalyticsOverall && mu.costAnalyticsOverall.byMonth) ||
          (mu.costAnalytics && mu.costAnalytics.byMonth) ||
          {},
        byBu: {
          ...((mu.costAnalytics && mu.costAnalytics.byBu) || {}),
          ...((tetr.costAnalytics && tetr.costAnalytics.byBu) || {}),
        },
      },
      costAnalyticsOverall: mu.costAnalyticsOverall || tetr.costAnalyticsOverall,
      channelBreakdown: mergeChannelBreakdown(mu.channelBreakdown, tetr.channelBreakdown),
      channelBreakdownByBu: mergeChannelBreakdownByBu(mu.channelBreakdownByBu, tetr.channelBreakdownByBu),
      currentChannelBreakdown: mergeChannelBreakdown(mu.currentChannelBreakdown, tetr.currentChannelBreakdown),
      currentChannelBreakdownByBu: mergeChannelBreakdownByBu(mu.currentChannelBreakdownByBu, tetr.currentChannelBreakdownByBu),
      channelEfficiencyOverall: mergeEfficiencyMap(mu.channelEfficiencyOverall, tetr.channelEfficiencyOverall),
      channelEfficiencyOverallByBu: mergeEfficiencyMapByBu(mu.channelEfficiencyOverallByBu, tetr.channelEfficiencyOverallByBu),
      channelEfficiencyMonthly: mergeMonthlyEfficiency(mu.channelEfficiencyMonthly, tetr.channelEfficiencyMonthly),
      channelEfficiencyMonthlyByBu: mergeMonthlyEfficiencyByBu(mu.channelEfficiencyMonthlyByBu, tetr.channelEfficiencyMonthlyByBu),
      channelMomSeries: mergeChannelMom(mu.channelMomSeries, tetr.channelMomSeries),
      channelMomByBu: mergeChannelMomByBu(mu.channelMomByBu, tetr.channelMomByBu),
      recruiterPerformance: mu.recruiterPerformanceOverall || mu.recruiterPerformance || {},
      recruiterPerformanceByBu: {
        ...(mu.recruiterPerformanceByBu || {}),
        ...(tetr.recruiterPerformanceByBu || {}),
      },
      checks: [
        ...(mu.checks || []),
        ...(tetr.checks || []),
      ],
      compliance: (mu.compliance && mu.compliance.length > 0) ? mu.compliance : (tetr.compliance || []),
      dailyReport: mu.dailyReport || tetr.dailyReport || null,
      attrition: (mu.attrition && mu.attrition.records?.length > 0)
        ? mu.attrition
        : (tetr.attrition || mu.attrition || null),
    };
  }, [datasets, activeUnit]);

  const slicerCounts = useMemo(() => {
    const { mu, tetr } = datasets;
    if (!mu || !tetr) return { overall: 0, mu: 0, tetr: 0 };
    const muOpen = sumManpower(mu.businessUnits || []).openRoles;
    const tetrOpen = sumManpower(tetr.businessUnits || []).openRoles;
    return {
      overall: muOpen + tetrOpen,
      mu: muOpen,
      tetr: tetrOpen,
    };
  }, [datasets]);

  const scopeBUs = useMemo(
    () => (data ? data.businessUnits.filter((b) => bu === 'all' || b.label === bu) : []),
    [data, bu]
  );
  const kpi = useMemo(() => sumManpower(scopeBUs), [scopeBUs]);
  const allTotals = useMemo(() => (data ? sumManpower(data.businessUnits) : null), [data]);
  const muTotals = useMemo(() => (datasets.mu ? sumManpower(datasets.mu.businessUnits) : null), [datasets.mu]);
  const tetrTotals = useMemo(() => (datasets.tetr ? sumManpower(datasets.tetr.businessUnits) : null), [datasets.tetr]);

  const hiringManagerOptions = useMemo(() => {
    if (!data || !Array.isArray(data.jobs)) return [];
    const set = new Set();
    data.jobs.forEach((j) => {
      if (j.isManualForm) return;
      if (bu !== 'all' && j.businessUnit !== bu) return;
      const hm = String(j.hiringManager || '').trim();
      if (hm && hm !== '—' && hm !== '-') set.add(hm);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data, bu]);

  useEffect(() => {
    if (selectedHm !== 'all' && !hiringManagerOptions.includes(selectedHm)) {
      setSelectedHm('all');
    }
  }, [hiringManagerOptions, selectedHm]);

  const getFilteredBuManpower = useCallback((buLabel, unitJobs, defaultManpower) => {
    if (selectedHm === 'all') return defaultManpower;
    const matched = (unitJobs || []).filter(
      (j) => !j.isManualForm && j.businessUnit === buLabel && norm(j.hiringManager) === norm(selectedHm)
    );
    return matched.reduce(
      (acc, j) => {
        const isOpen = norm(j.status) !== 'closed';
        acc.openRoles += isOpen ? 1 : 0;
        acc.total += Number(j.total) || 0;
        acc.yetToOffer += Number(j.yetToOffer) || 0;
        acc.offered += Number(j.offered) || 0;
        acc.joined += Number(j.joined) || 0;
        acc.pending += Number(j.pending) || 0;
        return acc;
      },
      { openRoles: 0, total: 0, yetToOffer: 0, offered: 0, joined: 0, pending: 0 }
    );
  }, [selectedHm]);

  const cvLess5Jobs = useMemo(() => {
    if (!data || !Array.isArray(data.jobs)) return [];
    return data.jobs.filter((j) => {
      if (j.isManualForm) return false;
      if (bu !== 'all' && j.businessUnit !== bu) return false;
      return Boolean(j.cvLess5);
    });
  }, [data, bu]);

  const checks = useMemo(
    () => (data ? data.checks.filter((c) => bu === 'all' || c.businessUnit === bu) : []),
    [data, bu]
  );
  const currentMonthAttrition = useMemo(() => {
    const currentYm = todayIST().slice(0, 7);
    const monthLabel = formatYearMonth(currentYm);
    const records = Array.isArray(data?.attrition?.records) ? data.attrition.records : [];

    const scopedRecords = records.filter((r) => {
      if (activeUnit !== 'overall' && r.unitKey && r.unitKey !== activeUnit) return false;
      if (bu !== 'all' && r.businessUnit !== bu) return false;
      return true;
    });

    const buMap = {};
    const ensureBu = (label) => {
      const key = label || 'Other';
      if (!buMap[key]) {
        buMap[key] = {
          label: key,
          openingHc: 0,
          joiners: 0,
          exits: 0,
          voluntary: 0,
          involuntary: 0,
          infant: 0,
        };
      }
      return buMap[key];
    };

    // Preserve official BU order first
    scopeBUs.forEach((b) => ensureBu(b.label));

    const exitRecords = [];
    scopedRecords.forEach((r) => {
      const node = ensureBu(r.businessUnit || 'Other');
      const joinedBefore = !r.dojYm || r.dojYm < currentYm;
      const exitedBefore = Boolean(r.isExited && r.exitYm && r.exitYm < currentYm);

      if (joinedBefore && !exitedBefore) {
        node.openingHc++;
      }
      if (r.dojYm === currentYm) {
        node.joiners++;
      }
      if (r.isExited && r.exitYm === currentYm) {
        node.exits++;
        if (r.exitType === 'Involuntary') node.involuntary++;
        else node.voluntary++;
        if (r.tenureDays !== null && r.tenureDays !== undefined && r.tenureDays <= 90) {
          node.infant++;
        }
        exitRecords.push(r);
      }
    });

    exitRecords.sort((a, b) => String(b.exitDate || '').localeCompare(String(a.exitDate || '')));

    const buRows = Object.values(buMap)
      .filter((row) => row.openingHc > 0 || row.joiners > 0 || row.exits > 0)
      .map((row) => {
        const closingHc = Math.max(0, row.openingHc + row.joiners - row.exits);
        const avgHc = (row.openingHc + closingHc) / 2;
        const attritionPct = avgHc > 0 ? (row.exits / avgHc) * 100 : 0;
        return { ...row, closingHc, avgHc, attritionPct };
      });

    const totalOpening = buRows.reduce((s, r) => s + r.openingHc, 0);
    const totalJoiners = buRows.reduce((s, r) => s + r.joiners, 0);
    const totalExits = buRows.reduce((s, r) => s + r.exits, 0);
    const totalVol = buRows.reduce((s, r) => s + r.voluntary, 0);
    const totalInvol = buRows.reduce((s, r) => s + r.involuntary, 0);
    const totalInfant = buRows.reduce((s, r) => s + r.infant, 0);
    const totalClosing = Math.max(0, totalOpening + totalJoiners - totalExits);
    const totalAvgHc = (totalOpening + totalClosing) / 2;
    const totalAttrPct = totalAvgHc > 0 ? (totalExits / totalAvgHc) * 100 : 0;

    return {
      currentYm,
      monthLabel,
      buRows,
      exitRecords,
      totals: {
        openingHc: totalOpening,
        joiners: totalJoiners,
        exits: totalExits,
        voluntary: totalVol,
        involuntary: totalInvol,
        infant: totalInfant,
        closingHc: totalClosing,
        avgHc: totalAvgHc,
        attritionPct: totalAttrPct,
      },
    };
  }, [data, activeUnit, bu, scopeBUs]);

  const updated = data
    ? new Date(data.fetchedAt).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
      })
    : '';

  const currentMeta = UNIT_META[activeUnit] || UNIT_META.overall;

  return (
    <AccessGate>
      {({ currentUser, onSignOut }) => (
        <MotionShell deps={[mainSectionTab, activeUnit, Boolean(data)]}>
          <style jsx global>{`
:root {
              color-scheme: dark;
              --aurora-strength: 1.80;
              --glass-alpha: 0.16;
              --glass-blur: 28px;
              --opt6-bg: #050912;
              --opt6-surface: #0f172a;
              --opt6-surface-soft: rgba(15, 23, 42, var(--glass-alpha));
              --opt6-glass-sheen: linear-gradient(
                145deg,
                rgba(255, 255, 255, 0.11) 0%,
                rgba(15, 23, 42, var(--glass-alpha)) 52%,
                rgba(8, 13, 24, 0.22) 100%
              );
              --opt6-border: rgba(255, 255, 255, 0.15);
              --opt6-border-strong: rgba(255, 255, 255, 0.26);
            }
html, body {
              background-color: var(--opt6-bg) !important;
              color: #f1f5f9 !important;
              font-family: var(--font-body), 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
              -webkit-font-smoothing: antialiased;
              -moz-osx-font-smoothing: grayscale;
            }
            button, input, select, textarea {
              font-family: inherit;
            }
            .page {
              position: relative;
              min-height: 100vh;
              background-color: var(--opt6-bg) !important;
              color: #f1f5f9 !important;
              overflow-x: clip;
            }
            /* Fixed Full-Page Multi-Tone Aurora Mesh (1.80x Strength, Static for Smooth Scroll) */
            .page::before {
              content: '';
              position: fixed;
              inset: 0;
              z-index: 0;
              pointer-events: none;
              background:
                radial-gradient(960px 600px at 8% 8%, rgba(16, 185, 129, 0.43), transparent 65%),
                radial-gradient(820px 520px at 36% 24%, rgba(6, 182, 212, 0.25), transparent 68%),
                radial-gradient(800px 500px at 90% 4%, rgba(234, 179, 8, 0.31), transparent 64%),
                radial-gradient(860px 640px at 78% 52%, rgba(99, 102, 241, 0.23), transparent 70%),
                radial-gradient(880px 560px at 14% 88%, rgba(20, 184, 166, 0.29), transparent 68%),
                radial-gradient(700px 480px at 88% 92%, rgba(245, 158, 11, 0.22), transparent 68%),
                linear-gradient(160deg, #07101f 0%, #050912 48%, #080d18 100%);
            }
            /* Subtle Top Specular Sheen & Soft Vignette for Text Legibility */
            .page::after {
              content: '';
              position: fixed;
              inset: 0;
              z-index: 0;
              pointer-events: none;
              background:
                radial-gradient(120% 80% at 50% 0%, rgba(255, 255, 255, 0.04), transparent 55%),
                radial-gradient(100% 100% at 50% 50%, rgba(2, 6, 15, 0.14) 40%, rgba(2, 6, 15, 0.48) 100%);
            }
            .page > header.top,
            .page > main.wrap {
              position: relative;
              z-index: 1;
            }
/* Headings & Hero KPI Numerals — Plus Jakarta Sans (-0.028em) */
            h1, h2, h3, h4,
            .opt6-title-row h1,
            .panel h2,
            section.panel h2,
            main section > div > h2,
            .opt6-kpi-num,
            .opt6-ticker-val,
            .attr-kpi-grid-6 > div > div:nth-child(2),
            .cost-kpi-grid > div > div:nth-child(2) > span:first-child {
              font-family: var(--font-heading), 'Plus Jakarta Sans', var(--font-body), sans-serif !important;
              font-variant-numeric: tabular-nums;
              letter-spacing: -0.028em;
            }

            /* Table Numbers & Data Cells — Inter (Tabular Aligned) */
            .n, td.n, th.n {
              font-family: var(--font-body), 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
              font-variant-numeric: tabular-nums;
              letter-spacing: -0.01em;
            }

            /* IDs, Dates, CTC Arrows & Code — JetBrains Mono */
            .mono, td.mono, span.mono, code {
              font-family: var(--font-mono), 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace !important;
              font-variant-numeric: tabular-nums;
              letter-spacing: -0.01em;
            }
            .wrap, .top-inner {
              max-width: 100% !important;
              width: 100% !important;
              padding-left: 20px !important;
              padding-right: 20px !important;
            }
            @media (max-width: 768px) {
              .wrap, .top-inner {
                padding-left: 12px !important;
                padding-right: 12px !important;
              }
            }

            /* Unified Crystal-Glass Panels Across Every Tab */
            .panel,
            section.panel,
            .figs > div {
              background: var(--opt6-glass-sheen) !important;
              border: 1px solid var(--opt6-border) !important;
              border-radius: 14px !important;
              color: #f1f5f9 !important;
              backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.18),
                inset 0 -1px 0 rgba(255, 255, 255, 0.04),
                0 14px 40px rgba(0, 0, 0, 0.36);
            }
            .panel h2,
            section.panel h2,
            main section > div > h2 {
              font-size: 19px !important;
              font-weight: 700 !important;
              color: #f8fafc !important;
              letter-spacing: -0.02em;
            }
            .kicker {
              font-size: 10.5px !important;
              font-weight: 700 !important;
              text-transform: uppercase !important;
              letter-spacing: 0.08em !important;
              color: #eab308 !important;
            }

            /* Frosted Crystal-Glass Header + Emerald-to-Gold Accent Line */
            header.top {
              position: relative;
              background: linear-gradient(
                180deg,
                rgba(15, 23, 42, 0.28) 0%,
                rgba(9, 14, 24, 0.18) 100%
              ) !important;
              border-top: none !important;
              border-bottom: none !important;
              padding: 10px 0 16px !important;
              margin-bottom: 18px !important;
              backdrop-filter: blur(var(--glass-blur)) saturate(170%);
              -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(170%);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.14),
                0 12px 34px rgba(0, 0, 0, 0.3);
              animation: fcHeaderDrop 560ms cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            header.top::after {
              content: '';
              position: absolute;
              left: 0;
              right: 0;
              bottom: 0;
              height: 2px;
              pointer-events: none;
              background: linear-gradient(
                90deg,
                rgba(16, 185, 129, 0.3) 0%,
                #10b981 18%,
                #34d399 44%,
                #eab308 78%,
                rgba(234, 179, 8, 0.4) 100%
              );
              box-shadow:
                0 0 16px rgba(16, 185, 129, 0.38),
                0 0 20px rgba(234, 179, 8, 0.28);
            }
            header.top .refresh {
              background: rgba(234, 179, 8, 0.14) !important;
              border: 1px solid rgba(234, 179, 8, 0.5) !important;
              color: #fde047 !important;
              backdrop-filter: blur(14px);
              -webkit-backdrop-filter: blur(14px);
              box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
            }
            header.top .refresh:hover:not(:disabled) {
              background: rgba(234, 179, 8, 0.24) !important;
              border-color: rgba(250, 204, 21, 0.78) !important;
            }
            .opt6-utility-bar {
              display: flex;
              align-items: center;
              justify-content: flex-end;
              gap: 10px;
              flex-wrap: wrap;
              padding-bottom: 10px;
              margin-bottom: 12px;
              border-bottom: 1px solid rgba(255, 255, 255, 0.11);
            }
            .opt6-header-main {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 16px;
              flex-wrap: wrap;
              border-top: none !important;
              padding-top: 2px !important;
            }
            .opt6-brand-stack {
              display: flex;
              flex-direction: column;
              gap: 8px;
              min-width: 0;
            }
            .opt6-title-row {
              display: flex;
              align-items: center;
              gap: 10px;
              flex-wrap: wrap;
            }
            .opt6-title-row h1 {
              margin: 0 !important;
              font-size: 23px !important;
              font-weight: 800 !important;
              color: #f8fafc !important;
              line-height: 1.15 !important;
            }
            .opt6-live-dot {
              width: 8px;
              height: 8px;
              border-radius: 50%;
              background: #10b981;
              box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.26);
              flex-shrink: 0;
            }

            /* Option 2: Dual-Brand Lockup in Title Bar */
.opt6-brand-lockup {
           display: inline-flex;
           align-items: center;
           gap: 12px;
           padding: 5px 12px;
           border-radius: 9px;
           background: rgba(15, 23, 42, 0.62);
           border: 1px solid rgba(148, 163, 184, 0.18);
           box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07);
           margin-right: 4px;
         }
            .opt6-brand-item {
              display: inline-flex;
              align-items: center;
            }
            .opt6-brand-sep {
              width: 1px;
              height: 22px;
              background: rgba(148, 163, 184, 0.28);
            }
            .opt6-title-sep {
              width: 1px;
              height: 24px;
              background: rgba(148, 163, 184, 0.22);
              margin: 0 2px;
            }

            /* Compact Segmented Entity Switcher */
            .opt6-entity-seg {
              display: inline-flex;
              align-items: center;
              gap: 3px;
              padding: 3px;
              border-radius: 10px;
              background: rgba(255, 255, 255, 0.04);
              border: 1px solid var(--opt6-border);
              width: fit-content;
              flex-wrap: wrap;
            }
            .opt6-entity-btn {
              display: inline-flex;
              align-items: center;
              gap: 6px;
              padding: 5px 11px;
              border-radius: 7px;
              border: 1px solid transparent;
              background: transparent;
              color: #94a3b8;
              font-size: 12.5px;
              font-weight: 600;
              cursor: pointer;
              transition: all 0.14s ease;
            }
            .opt6-entity-btn:hover {
              color: #f8fafc;
              background: rgba(255, 255, 255, 0.05);
            }
            .opt6-entity-btn.active {
              background: #059669;
              border-color: rgba(16, 185, 129, 0.65);
              color: #ffffff;
              box-shadow: 0 2px 10px rgba(5, 150, 105, 0.3);
            }
            .opt6-entity-count {
              font-size: 11px;
              font-weight: 700;
              padding: 1px 6px;
              border-radius: 999px;
              background: rgba(255, 255, 255, 0.09);
              color: #cbd5e1;
              font-variant-numeric: tabular-nums;
            }
            .opt6-entity-btn.active .opt6-entity-count {
              background: rgba(0, 0, 0, 0.26);
              color: #ffffff;
            }

            /* Compact Header Conversion Ticker Shell */
.opt6-ticker-shell {
           display: inline-flex;
           align-items: center;
           flex-wrap: wrap;
           gap: 2px;
           padding: 4px 6px;
           border-radius: 11px;
           background: rgba(15, 23, 42, 0.72);
           border: 1px solid var(--opt6-border-strong);
           box-shadow:
             inset 0 1px 0 rgba(255, 255, 255, 0.07),
             0 6px 20px rgba(0, 0, 0, 0.28);
         }
.opt6-ticker-badge {
              display: flex;
              flex-direction: column;
              gap: 3px;
              min-width: 142px;
              padding: 4px 8px;
              border-radius: 7px;
              border: 1px solid transparent;
              background: transparent;
              color: inherit;
              text-align: left;
              cursor: pointer;
              transition: background 0.15s ease, border-color 0.15s ease;
            }
            .opt6-ticker-badge:hover {
              background: rgba(255, 255, 255, 0.05);
              border-color: rgba(148, 163, 184, 0.22);
            }
            .opt6-ticker-top,
            .opt6-ticker-bottom {
              display: flex;
              align-items: baseline;
              justify-content: space-between;
              gap: 7px;
              width: 100%;
            }
            .opt6-ticker-label {
              font-size: 10px;
              font-weight: 700;
              letter-spacing: 0.06em;
              color: #94a3b8;
              white-space: nowrap;
            }
            .opt6-ticker-delta {
              font-size: 11px;
              font-weight: 700;
              font-variant-numeric: tabular-nums;
              white-space: nowrap;
            }
            .opt6-ticker-main {
              display: inline-flex;
              align-items: baseline;
              gap: 4px;
            }
            .opt6-ticker-val {
              font-size: 16.5px;
              font-weight: 800;
              color: #f8fafc;
              line-height: 1.1;
              font-variant-numeric: tabular-nums;
            }
            .opt6-ticker-unit {
              font-size: 9.5px;
              font-weight: 700;
              color: #64748b;
              letter-spacing: 0.04em;
            }
            .opt6-ticker-prev {
              font-size: 10.5px;
              color: #64748b;
              font-weight: 500;
              white-space: nowrap;
              font-variant-numeric: tabular-nums;
            }
            .opt6-ticker-divider {
              width: 1px;
              height: 32px;
              background: rgba(148, 163, 184, 0.18);
              margin: 0 2px;
            }
            .opt6-ticker-controls {
              display: flex;
              flex-direction: column;
              gap: 4px;
              padding: 2px 4px 2px 6px;
            }
            .opt6-quick-toggle {
              display: inline-flex;
              padding: 2px;
              border-radius: 6px;
              background: rgba(255, 255, 255, 0.05);
              border: 1px solid rgba(148, 163, 184, 0.22);
            }
            .opt6-quick-toggle button {
              border: none;
              background: transparent;
              color: #94a3b8;
              font-size: 10px;
              font-weight: 700;
              padding: 2px 7px;
              border-radius: 4px;
              cursor: pointer;
              transition: all 0.14s ease;
            }
            .opt6-quick-toggle button.active {
              background: #059669;
              color: #ffffff;
            }
            .opt6-month-select {
              height: 22px;
              padding: 0 6px;
              border-radius: 5px;
              border: 1px solid rgba(148, 163, 184, 0.24);
              background: rgba(255, 255, 255, 0.04);
              color: #cbd5e1;
              font-size: 10.5px;
              font-weight: 600;
              cursor: pointer;
            }

            /* Wrapped Business Unit Pills (No Scrollbar or Clipping) */
            .opt6-bu-nav {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 6px;
              margin-bottom: 14px;
            }
            .chip {
              background-color: rgba(255, 255, 255, 0.045) !important;
              border: 1px solid var(--opt6-border) !important;
              color: #cbd5e1 !important;
              font-size: 12px !important;
              font-weight: 600 !important;
              padding: 5px 11px !important;
              border-radius: 999px !important;
              white-space: nowrap !important;
              transition: all 0.16s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .chip:hover {
              border-color: var(--opt6-border-strong) !important;
              color: #ffffff !important;
              transform: translateY(-1px);
            }
            .chip.on {
              background-color: #059669 !important;
              border-color: #10b981 !important;
              color: #ffffff !important;
              box-shadow: 0 2px 8px rgba(5, 150, 105, 0.28);
            }

/* ---------- Fluid & Cinematic Global Motion (60/120fps GPU Composited) ---------- */
            .fc-block {
              transition:
                opacity 620ms cubic-bezier(0.16, 1, 0.3, 1) var(--fc-delay, 0ms),
                transform 680ms cubic-bezier(0.16, 1, 0.3, 1) var(--fc-delay, 0ms);
            }
            .fc-block.fc-pending {
              opacity: 0;
              transform: translate3d(0, 16px, 0);
              will-change: opacity, transform;
            }
            .fc-block.fc-visible {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
            .fc-block.fc-settled {
              will-change: auto;
              transform: none;
              transition:
                transform 240ms cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 240ms cubic-bezier(0.16, 1, 0.3, 1),
                border-color 220ms ease,
                background-color 220ms ease;
            }

            .fc-expand-row {
              animation: fcExpandIn 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
            }

            /* Modal Entrances */
            .fc-modal-backdrop {
              animation: fcFadeIn 200ms ease-out both;
            }
            .fc-modal-panel {
              animation: fcModalIn 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
            }

            /* Smooth horizontal progress bar fills across all panels */
            .panel div[style*='border-radius: 999px'] > div {
              transition: width 760ms cubic-bezier(0.16, 1, 0.3, 1);
            }

            /* Executive hover lift once cards have settled */
            .attr-kpi-grid-6 > div.fc-settled:hover,
            .cost-kpi-grid > div.fc-settled:hover,
            .opt6-kpi-grid > *.fc-settled:hover {
              transform: translate3d(0, -3px, 0);
              box-shadow: 0 12px 26px rgba(0, 0, 0, 0.32);
            }

            @keyframes fcHeaderDrop {
              0% {
                opacity: 0;
                transform: translate3d(0, -8px, 0);
              }
              100% {
                opacity: 1;
                transform: translate3d(0, 0, 0);
              }
            }
            @keyframes fcExpandIn {
              0% {
                opacity: 0;
                transform: translate3d(0, -6px, 0);
              }
              100% {
                opacity: 1;
                transform: translate3d(0, 0, 0);
              }
            }
            @keyframes fcFadeIn {
              0% { opacity: 0; }
              100% { opacity: 1; }
            }
            @keyframes fcModalIn {
              0% {
                opacity: 0;
                transform: translate3d(0, 14px, 0) scale(0.985);
              }
              100% {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
              }
            }
            @keyframes fcUnderlineIn {
              0% {
                opacity: 0;
                transform: scaleX(0.35);
              }
              100% {
                opacity: 1;
                transform: scaleX(1);
              }
            }

            /* Option 1: Minimalist Underline View Switcher */
            .opt1-tab-bar {
              display: flex;
              align-items: center;
              gap: 8px;
              width: 100%;
              margin-top: 28px;
              margin-bottom: 10px;
              border-bottom: 1px solid rgba(148, 163, 184, 0.16);
              overflow-x: auto;
              scrollbar-width: none;
            }
            .opt1-tab-bar::-webkit-scrollbar {
              display: none;
            }
            .opt1-tab-btn {
              position: relative;
              display: inline-flex;
              align-items: center;
              gap: 9px;
              padding: 12px 16px 13px;
              border: none;
              background: transparent;
              color: #94a3b8;
              font-size: 14px;
              font-weight: 600;
              white-space: nowrap;
              cursor: pointer;
              transition: color 0.16s ease, background 0.16s ease;
              border-radius: 8px 8px 0 0;
            }
            .opt1-tab-btn:hover {
              color: #e2e8f0;
              background: rgba(255, 255, 255, 0.03);
            }
            .opt1-tab-btn.active {
              color: #f8fafc;
              font-weight: 700;
            }
            .opt1-tab-btn.active::after {
              content: '';
              position: absolute;
              left: 0;
              right: 0;
              bottom: -1px;
              height: 2px;
              background: #10b981;
              border-radius: 2px 2px 0 0;
              box-shadow: 0 0 12px rgba(16, 185, 129, 0.75);
              animation: fcUnderlineIn 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            .opt1-tab-icon {
              display: inline-flex;
              align-items: center;
              color: #64748b;
              transition: color 0.16s ease;
            }
            .opt1-tab-btn:hover .opt1-tab-icon {
              color: #cbd5e1;
            }
            .opt1-tab-btn.active .opt1-tab-icon {
              color: #34d399;
            }
            .opt1-tab-badge {
              font-size: 11px;
              font-weight: 600;
              padding: 2px 8px;
              border-radius: 999px;
              background: rgba(148, 163, 184, 0.1);
              border: 1px solid rgba(148, 163, 184, 0.14);
              color: #94a3b8;
              transition: all 0.16s ease;
            }
            .opt1-tab-btn.active .opt1-tab-badge {
              background: rgba(16, 185, 129, 0.14);
              border-color: rgba(16, 185, 129, 0.35);
              color: #34d399;
              font-weight: 700;
            }

            /* Option 6 Top-Accented Minimalist KPI Cards */
.opt6-kpi-grid {
              display: grid;
              grid-template-columns: repeat(7, minmax(0, 1fr));
              gap: 12px;
              margin-bottom: 20px;
            }
            @media (max-width: 1320px) {
              .opt6-kpi-grid {
                grid-template-columns: repeat(4, minmax(0, 1fr));
              }
            }
            @media (max-width: 900px) {
              .opt6-kpi-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
              }
            }
            @media (max-width: 640px) {
              .opt6-kpi-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
              }
              .opt6-ticker-divider {
                display: none;
              }
            }
.opt6-kpi-card {
           background: var(--opt6-surface-soft);
           border: 1px solid var(--opt6-border);
           border-top: 2px solid rgba(148, 163, 184, 0.32);
           border-radius: 12px;
           padding: 13px 15px;
           display: flex;
           flex-direction: column;
           justify-content: space-between;
           gap: 6px;
           min-height: 92px;
           box-shadow:
             inset 0 1px 0 rgba(255, 255, 255, 0.05),
             0 6px 20px rgba(0, 0, 0, 0.24);
         }
            .opt6-kpi-card.clickable {
              cursor: pointer;
            }
            .opt6-kpi-card.clickable:hover {
              border-color: var(--opt6-border-strong);
              background: rgba(30, 41, 59, 0.72);
            }
            .opt6-kpi-card.accent-sky {
              border-top-color: #38bdf8;
            }
            .opt6-kpi-card.accent-emerald {
              border-top-color: #10b981;
            }
            .opt6-kpi-card.accent-gold {
              border-top-color: #eab308;
              background: linear-gradient(180deg, rgba(234, 179, 8, 0.09) 0%, rgba(17, 24, 39, 0.78) 100%);
            }
            .opt6-kpi-card.accent-rose {
              border-top-color: #f87171 !important;
              background: linear-gradient(155deg, rgba(248, 113, 113, 0.19) 0%, rgba(15, 23, 42, var(--glass-alpha)) 62%) !important;
            }              
            .opt6-kpi-head {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 6px;
              font-size: 12px;
              font-weight: 600;
              color: #94a3b8;
            }
            .opt6-kpi-num {
              font-size: 27px;
              font-weight: 800;
              line-height: 1.1;
              color: #f8fafc;
              font-variant-numeric: tabular-nums;
              letter-spacing: -0.025em;
            }
            .opt6-kpi-sub {
              font-size: 11px;
              color: #64748b;
              font-weight: 500;
              line-height: 1.3;
            }
            .opt6-pill-tag {
              font-size: 9.5px;
              font-weight: 700;
              padding: 2px 7px;
              border-radius: 999px;
              text-transform: uppercase;
              letter-spacing: 0.04em;
              white-space: nowrap;
            }

            /* Unified Sleek Tables Across All Sections */
            table.bu-table {
              width: 100% !important;
            }
table.bu-table,
         table.jobs {
           background-color: rgba(13, 20, 36, 0.76) !important;
           color: #f1f5f9 !important;
           border-collapse: collapse;
         }
            table.bu-table td,
            table.jobs td {
              border-bottom-color: rgba(148, 163, 184, 0.08) !important;
              color: #e2e8f0 !important;
            }
            table.bu-table tbody tr:hover,
            table.jobs tbody tr:hover {
              background: rgba(56, 189, 248, 0.055) !important;
            }
            table.bu-table,
            table.bu-table tr,
            table.bu-table th,
            table.bu-table td,
            table.jobs,
            table.jobs tr,
            table.jobs th,
            table.jobs td {
              border-color: rgba(148, 163, 184, 0.09) !important;
            }
            table.bu-table button.link {
              color: #e2e8f0 !important;
              border-bottom-color: rgba(148, 163, 184, 0.25) !important;
              text-decoration-color: rgba(148, 163, 184, 0.25) !important;
              font-weight: 600;
            }
            .table-scroll {
              overflow-x: auto !important;
              -webkit-overflow-scrolling: touch;
              scrollbar-width: thin;
              scrollbar-color: rgba(148, 163, 184, 0.4) rgba(15, 23, 42, 0.35);
              background: transparent !important;
              border-color: var(--opt6-border) !important;
              border-radius: 12px;
            }
            .table-scroll::-webkit-scrollbar {
              height: 7px;
            }
            .table-scroll::-webkit-scrollbar-track {
              background: rgba(15, 23, 42, 0.35);
              border-radius: 999px;
            }
            .table-scroll::-webkit-scrollbar-thumb {
              background: rgba(148, 163, 184, 0.4);
              border-radius: 999px;
            }
            .table-scroll::-webkit-scrollbar-thumb:hover {
              background: rgba(148, 163, 184, 0.65);
            }
            table,
            table.sleek-funnel-table,
            svg {
              background: transparent !important;
            }
              /* Crystal-Glass Overrides for Header Pills, BU Chips, KPIs, Tables & Modals */
            .opt6-brand-lockup,
            .opt6-entity-seg,
            .opt6-ticker-shell {
              background: rgba(15, 23, 42, var(--glass-alpha)) !important;
              border-color: rgba(255, 255, 255, 0.16) !important;
              backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.16),
                0 6px 22px rgba(0, 0, 0, 0.26);
            }
            .chip {
              background: rgba(255, 255, 255, 0.06) !important;
              border-color: rgba(255, 255, 255, 0.14) !important;
              backdrop-filter: blur(18px) saturate(155%);
              -webkit-backdrop-filter: blur(18px) saturate(155%);
            }
            .chip.on {
              background: rgba(16, 185, 129, 0.85) !important;
              border-color: rgba(52, 211, 153, 0.88) !important;
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.25),
                0 4px 16px rgba(16, 185, 129, 0.34);
            }
            .opt6-kpi-card {
              background: var(--opt6-glass-sheen) !important;
              border: 1px solid rgba(255, 255, 255, 0.15) !important;
              border-top-width: 2px !important;
              backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.18),
                0 8px 26px rgba(0, 0, 0, 0.28);
            }
            .opt6-kpi-card.clickable:hover {
              background: linear-gradient(
                145deg,
                rgba(255, 255, 255, 0.14) 0%,
                rgba(15, 23, 42, 0.26) 60%
              ) !important;
              border-color: rgba(255, 255, 255, 0.28) !important;
            }
            .opt6-kpi-card.accent-sky {
              border-top-color: #38bdf8 !important;
              background: linear-gradient(155deg, rgba(56, 189, 248, 0.18) 0%, rgba(15, 23, 42, var(--glass-alpha)) 62%) !important;
            }
            .opt6-kpi-card.accent-emerald {
              border-top-color: #10b981 !important;
              background: linear-gradient(155deg, rgba(16, 185, 129, 0.19) 0%, rgba(15, 23, 42, var(--glass-alpha)) 62%) !important;
            }
            .opt6-kpi-card.accent-gold {
              border-top-color: #eab308 !important;
              background: linear-gradient(155deg, rgba(234, 179, 8, 0.19) 0%, rgba(15, 23, 42, var(--glass-alpha)) 62%) !important;
            }

            /* Frosted Outer Manpower Table */
            main.wrap > section > .table-scroll {
              background: var(--opt6-glass-sheen) !important;
              border: 1px solid var(--opt6-border) !important;
              backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(165%);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.16),
                0 12px 34px rgba(0, 0, 0, 0.32);
            }
            table.bu-table,
            table.jobs {
              background-color: transparent !important;
            }
            table.bu-table thead th,
            table.jobs thead th {
              background-color: rgba(15, 23, 42, 0.34) !important;
            }
            table.bu-table tbody tr:hover,
            table.jobs tbody tr:hover {
              background: rgba(255, 255, 255, 0.065) !important;
            }

            /* Frosted Glass Modals (kept denser so underlying numbers don't bleed through) */
            .fc-modal-backdrop {
              background: rgba(3, 7, 18, 0.6) !important;
              backdrop-filter: blur(10px);
              -webkit-backdrop-filter: blur(10px);
            }
            .fc-modal-panel {
              background: linear-gradient(
                145deg,
                rgba(19, 29, 48, 0.82) 0%,
                rgba(9, 14, 24, 0.88) 100%
              ) !important;
              border: 1px solid rgba(255, 255, 255, 0.18) !important;
              backdrop-filter: blur(var(--glass-blur)) saturate(160%);
              -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%);
              box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.16),
                0 24px 64px rgba(0, 0, 0, 0.55) !important;
            }

            /* Accessibility: Honor OS Reduced Motion Preference */
            @media (prefers-reduced-motion: reduce) {
              header.top,
              .fc-block.fc-visible,
              .fc-row.fc-visible,
              .fc-expand-row,
              .fc-visible .fc-svg-bar,
              .fc-visible .fc-svg-line,
              .fc-modal-backdrop,
              .fc-modal-panel,
              .opt1-tab-btn.active::after {
                animation: none !important;
              }
              .fc-block.fc-pending,
              .fc-row.fc-pending,
              .fc-pending .fc-svg-bar {
                opacity: 1 !important;
                transform: none !important;
              }
              .fc-pending .fc-svg-line {
                stroke-dasharray: none !important;
                stroke-dashoffset: 0 !important;
              }
              .attr-kpi-grid-6 > div:hover,
              .cost-kpi-grid > div:hover,
              .opt6-kpi-grid > *:hover,
              .chip:hover {
                transform: none !important;
              }
            }
              /* ---------- UI Polish Upgrades ---------- */

            /* 1. Table Typography, Chevrons & Dimmed Zeros */
            table.bu-table thead th,
            table.jobs thead th {
              font-style: normal !important;
              text-transform: uppercase !important;
              font-size: 11px !important;
              font-weight: 700 !important;
              letter-spacing: 0.06em !important;
              color: #94a3b8 !important;
              padding-top: 12px !important;
              padding-bottom: 12px !important;
            }
            table.bu-table button.link {
              display: inline-flex !important;
              align-items: center !important;
              gap: 7px !important;
              border-bottom: none !important;
              text-decoration: none !important;
            }
            table.bu-table button.link:hover {
              color: #ffffff !important;
            }
            .bu-chevron {
              color: #64748b;
              flex-shrink: 0;
              transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), color 0.16s ease;
            }
            .bu-chevron.open {
              transform: rotate(90deg);
              color: #34d399;
            }
            table.bu-table button.link:hover .bu-chevron {
              color: #cbd5e1;
            }
            .bu-zero {
              color: #94a3b8;
              opacity: 0.32;
              font-weight: 500;
              font-variant-numeric: tabular-nums;
            }
            .bu-metric-pill:hover {
              transform: translateY(-1px);
              filter: brightness(1.16);
            }

            /* 2. Header & Ticker Contrast */
            .opt6-ticker-unit,
            .opt6-ticker-prev {
              color: #94a3b8 !important;
            }
            .opt6-ticker-badge:hover .opt6-ticker-prev {
              color: #cbd5e1 !important;
            }
            .opt6-ticker-bottom {
              gap: 9px !important;
            }
            .opt6-search-trigger {
              display: inline-flex;
              align-items: center;
              gap: 8px;
              height: 30px;
              padding: 0 10px;
              border-radius: 7px;
              border: 1px solid rgba(255, 255, 255, 0.15);
              background: rgba(15, 23, 42, 0.35);
              color: #cbd5e1;
              font-size: 12px;
              font-weight: 600;
              cursor: pointer;
              backdrop-filter: blur(14px);
              -webkit-backdrop-filter: blur(14px);
              transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
            }
            .opt6-search-trigger:hover {
              border-color: rgba(56, 189, 248, 0.5);
              background: rgba(56, 189, 248, 0.12);
              color: #ffffff;
            }
            .opt6-search-kbd {
              padding: 1px 5px;
              border-radius: 4px;
              font-size: 10px;
              font-weight: 700;
              color: #94a3b8;
              background: rgba(255, 255, 255, 0.08);
              border: 1px solid rgba(255, 255, 255, 0.14);
            }

            /* 3. KPI Card Balance & Glass Cursor Glow */
            .opt6-kpi-card {
              position: relative;
              overflow: hidden;
            }
            .opt6-kpi-card::after {
              content: '';
              position: absolute;
              inset: 0;
              border-radius: inherit;
              pointer-events: none;
              opacity: 0;
              transition: opacity 0.22s ease;
              background: radial-gradient(
                240px circle at var(--mx, 50%) var(--my, 50%),
                rgba(255, 255, 255, 0.16),
                rgba(56, 189, 248, 0.06) 40%,
                transparent 72%
              );
            }
            .opt6-kpi-card:hover::after {
              opacity: 1;
            }
            .opt6-kpi-card.accent-indigo {
              border-top-color: #818cf8 !important;
              background: linear-gradient(155deg, rgba(129, 140, 248, 0.15) 0%, rgba(15, 23, 42, var(--glass-alpha)) 62%) !important;
            }
            .opt6-kpi-card.accent-cyan {
              border-top-color: #22d3ee !important;
              background: linear-gradient(155deg, rgba(34, 211, 238, 0.15) 0%, rgba(15, 23, 42, var(--glass-alpha)) 62%) !important;
            }
            .opt6-kpi-bar {
              position: absolute;
              left: 0;
              right: 0;
              bottom: 0;
              height: 3px;
              background: rgba(255, 255, 255, 0.06);
              overflow: hidden;
              pointer-events: none;
            }
            .opt6-kpi-bar > span {
              display: block;
              height: 100%;
              border-radius: 0 3px 3px 0;
              transition: width 760ms cubic-bezier(0.22, 1, 0.36, 1);
            }

            /* 4. Toolbar Glass Alignment */
            .opt6-toolbar-select {
              height: 36px !important;
              padding: 0 12px !important;
              border-radius: 9px !important;
              background: rgba(15, 23, 42, 0.34) !important;
              color: #f8fafc !important;
              border: 1px solid rgba(56, 189, 248, 0.42) !important;
              font-weight: 600 !important;
              font-size: 12.5px !important;
              cursor: pointer;
              backdrop-filter: blur(16px);
              -webkit-backdrop-filter: blur(16px);
              box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
            }
            .opt6-toolbar-alert {
              display: inline-flex;
              align-items: center;
              gap: 9px;
              height: 36px;
              padding: 0 12px;
              border-radius: 9px;
              font-weight: 700;
              font-size: 12.5px;
              cursor: pointer;
              backdrop-filter: blur(16px);
              -webkit-backdrop-filter: blur(16px);
              box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
            }  
          `}          
          </style>

          <header className="top">
            <div className="top-inner" style={{ display: 'block' }}>
              {data && (
                  <button
                    type="button"
                    className="opt6-search-trigger"
                    onClick={() => setShowQuickSearch(true)}
                    title="Quick Search (Ctrl+K)"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <span>Search</span>
                    <kbd className="opt6-search-kbd">Ctrl K</kbd>
                  </button>
                )}
              {/* Slim Utility Strip: Timestamp, Refresh, Sign Out */}
              <div className="opt6-utility-bar">
                {data && (
                  <span className="stamp" style={{ fontSize: '11.5px', color: '#94a3b8', marginRight: 'auto' }}>
                    Last synced {updated} IST
                  </span>
                )}
                <button
                  type="button"
                  className="refresh"
                  onClick={() => load(true)}
                  disabled={refreshing}
                  style={{ height: '30px', padding: '0 11px', fontSize: '12px', borderRadius: '7px' }}
                >
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" className={refreshing ? 'spin' : ''}>
                    <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {refreshing ? 'Refreshing…' : 'Refresh data'}
                </button>
                {currentUser && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    title={`Signed in as ${currentUser.email}`}
                    style={{
                      height: '30px',
                      padding: '0 10px',
                      borderRadius: '7px',
                      border: '1px solid rgba(148, 163, 184, 0.22)',
                      background: 'rgba(255, 255, 255, 0.04)',
                      color: '#cbd5e1',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {currentUser.name} · Sign out
                  </button>
                )}
              </div>

              {/* Main Option 6 Header: Brand + Title + Entity Switcher + Mini Conversion Tickers */}
              <div
                className="opt6-header-main"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  paddingTop: '14px',
                  borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                }}
              >
                <div
                  className="opt6-brand-stack"
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '16px',
                    flex: '1 1 auto',
                  }}
                >
                  <div
                    className="opt6-title-row"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <DualBrandLockup activeUnit={activeUnit} />
                    <span
                      className="opt6-title-sep"
                      aria-hidden="true"
                      style={{
                        width: '1px',
                        height: '26px',
                        background: 'rgba(148, 163, 184, 0.24)',
                      }}
                    />
                    <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>
                      Talent Acquisition
                    </h1>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: 'rgba(16, 185, 129, 0.14)',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        color: '#34d399',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                      }}
                      title="Live sheet sync active"
                    >
                      <span className="opt6-live-dot" style={{ margin: 0 }} />
                      LIVE
                    </span>
                    <span style={{ fontSize: '12.5px', color: '#94a3b8', fontWeight: 500 }}>
                      · {currentMeta.title}
                    </span>
                  </div>

                  {data && (
                    <nav
                      className="opt6-entity-seg"
                      aria-label="Payroll Unit Slicer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        margin: 0,
                      }}
                    >
                      {Object.values(UNIT_META).map((u) => {
                        const isSelected = activeUnit === u.key;
                        return (
                          <button
                            key={u.key}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectUnit(u.key)}
                            className={`opt6-entity-btn${isSelected ? ' active' : ''}`}
                          >
                            <span>{u.label}</span>
                            <span className="opt6-entity-count">{fmt(slicerCounts[u.key])}</span>
                          </button>
                        );
                      })}
                    </nav>
                  )}
                </div>

{data && (
                  <ConversionTickerGroup
                    funnelAnalytics={data.funnelAnalytics}
                    attritionData={data.attrition}
                    unitKey={activeUnit}
                    selectedBu={bu}
                    onJumpToFunnel={() => {
                      setMainSectionTab('reports');
                      setTimeout(() => {
                        const el = document.getElementById('recruitment-funnel-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 60);
                    }}
                    onOpenAttrition={() => setShowCurrentAttritionModal(true)}
                  />
                )}
              </div>
            </div>
          </header>

          <main className="wrap">
            {error && (
              <div className="alert" role="alert">
                <strong>Could not load the dashboard.</strong> {error}
                <button type="button" onClick={() => load(false)}>Try again</button>
              </div>
            )}
            {notice && <div className="note" role="status">{notice}</div>}
            {data?.source === 'mock' && <div className="note">Showing generated sample data, not your sheet.</div>}
            {!data && !error && <p className="muted loading">Loading TA data…</p>}

            {data && (
              <>
                <nav className="opt6-bu-nav" aria-label="Business Unit">
                  {['all', ...data.businessUnits.map((b) => b.label)].map((label) => (
                    <button
                      key={label}
                      type="button"
                      className={bu === label ? 'chip on' : 'chip'}
                      aria-pressed={bu === label}
                      onClick={() => { setBu(label); setShowAll(false); }}
                    >
                      {label === 'all' ? 'All Business Units' : label}
                    </button>
                  ))}
                </nav>

                <section aria-label="Manpower summary" className="opt6-kpi-grid">
                  <div className="opt6-kpi-card">
                    <div className="opt6-kpi-head">
                      <span>Open Roles</span>
                    </div>
                    <strong className="opt6-kpi-num"><CountUpNum value={kpi.openRoles} /></strong>
                    <div className="opt6-kpi-sub">
                      {kpi.needToClose > 0 ? (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '1px 7px',
                            borderRadius: '999px',
                            background: 'rgba(234, 179, 8, 0.14)',
                            border: '1px solid rgba(234, 179, 8, 0.35)',
                            color: '#fbbf24',
                            fontWeight: 700,
                            fontSize: '10.5px',
                          }}
                        >
                          {fmt(kpi.needToClose)} need to close
                        </span>
                      ) : (
                        'Active requisitions'
                      )}
                    </div>
                  </div>

                  <div
                    className="opt6-kpi-card accent-sky clickable"
                    role="button"
                    tabIndex={0}
                    onClick={() => setShowPositionsSplitModal(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setShowPositionsSplitModal(true);
                      }
                    }}
                    title="Click to view split between Ad-Hoc, Monthly Approved & Last Month C/F"
                  >
                    <div className="opt6-kpi-head">
                      <span>Total Positions</span>
                      <span
                        className="opt6-pill-tag"
                        style={{
                          background: 'rgba(56, 189, 248, 0.15)',
                          border: '1px solid rgba(56, 189, 248, 0.42)',
                          color: '#38bdf8',
                        }}
                      >
                        View Split
                      </span>
                    </div>
                    <strong className="opt6-kpi-num" style={{ color: '#f8fafc' }}>
                      <CountUpNum value={kpi.total} />
                    </strong>
                    <div className="opt6-kpi-sub">Click for Ad-Hoc · Approved · C/F</div>
                  </div>

<div className="opt6-kpi-card accent-indigo">
                    <div className="opt6-kpi-head">
                      <span>Yet to Offer</span>
                      <span
                        className="opt6-pill-tag"
                        style={{
                          background: 'rgba(129, 140, 248, 0.16)',
                          border: '1px solid rgba(129, 140, 248, 0.42)',
                          color: '#a5b4fc',
                        }}
                      >
                        {kpi.total > 0 ? `${((kpi.yetToOffer / kpi.total) * 100).toFixed(1)}%` : '0.0%'}
                      </span>
                    </div>
                    <strong className="opt6-kpi-num" style={{ color: '#e0e7ff' }}>
                      <CountUpNum value={kpi.yetToOffer} />
                    </strong>
                    <div className="opt6-kpi-sub">Offer pipeline · share of total</div>
                    <div className="opt6-kpi-bar">
                      <span style={{ width: `${kpi.total > 0 ? Math.min(100, (kpi.yetToOffer / kpi.total) * 100) : 0}%`, background: '#818cf8' }} />
                    </div>
                  </div>

                  <div className="opt6-kpi-card accent-cyan">
                    <div className="opt6-kpi-head">
                      <span>Offered</span>
                      <span
                        className="opt6-pill-tag"
                        style={{
                          background: 'rgba(56, 189, 248, 0.16)',
                          border: '1px solid rgba(56, 189, 248, 0.42)',
                          color: '#38bdf8',
                        }}
                      >
                        {kpi.total > 0 ? `${((kpi.offered / kpi.total) * 100).toFixed(1)}%` : '0.0%'}
                      </span>
                    </div>
                    <strong className="opt6-kpi-num" style={{ color: '#e0f2fe' }}>
                      <CountUpNum value={kpi.offered} />
                    </strong>
                    <div className="opt6-kpi-sub">Active offers · share of total</div>
                    <div className="opt6-kpi-bar">
                      <span style={{ width: `${kpi.total > 0 ? Math.min(100, (kpi.offered / kpi.total) * 100) : 0}%`, background: '#38bdf8' }} />
                    </div>
                  </div>

                  <div className="opt6-kpi-card accent-emerald">
                    <div className="opt6-kpi-head">
                      <span>Joined</span>
                      <span
                        className="opt6-pill-tag"
                        style={{
                          background: 'rgba(16, 185, 129, 0.18)',
                          border: '1px solid rgba(16, 185, 129, 0.48)',
                          color: '#34d399',
                        }}
                      >
                        {kpi.total > 0 ? `${((kpi.joined / kpi.total) * 100).toFixed(1)}% filled` : '0.0%'}
                      </span>
                    </div>
                    <strong className="opt6-kpi-num" style={{ color: '#34d399' }}>
                      <CountUpNum value={kpi.joined} />
                    </strong>
                    <div className="opt6-kpi-sub">Current cycle · joined / total</div>
                    <div className="opt6-kpi-bar">
                      <span style={{ width: `${kpi.total > 0 ? Math.min(100, (kpi.joined / kpi.total) * 100) : 0}%`, background: '#10b981' }} />
                    </div>
                  </div>
                  <div
                    className="opt6-kpi-card accent-gold clickable"
                    role="button"
                    tabIndex={0}
                    onClick={() => setShowPendingHealthModal(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setShowPendingHealthModal(true);
                      }
                    }}
                    title="Click to view Pending Positions split by Job Health (On Track, Delayed, Critical)"
                  >
                    <div className="opt6-kpi-head">
                      <span>Pending Positions</span>
                      <span
                        className="opt6-pill-tag"
                        style={{
                          background: 'rgba(234, 179, 8, 0.18)',
                          border: '1px solid rgba(234, 179, 8, 0.48)',
                          color: '#eab308',
                        }}
                      >
                        Job Health
                      </span>
                    </div>
                    <strong className="opt6-kpi-num" style={{ color: '#fde047' }}>
                      <CountUpNum value={kpi.pending} />
                    </strong>
                    <div className="opt6-kpi-sub" style={{ color: '#eab308' }}>
                      Click for On Track · Delayed · Critical
                    </div>
                  </div>
                  <div
                    className="opt6-kpi-card accent-rose clickable"
                    role="button"
                    tabIndex={0}
                    onClick={() => setShowCurrentAttritionModal(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setShowCurrentAttritionModal(true);
                      }
                    }}
                    title={`Click for BU-wise ${currentMonthAttrition.monthLabel} attrition split and exited employee list`}
                  >
                    <div className="opt6-kpi-head">
                      <span>Attrition ({currentMonthAttrition.monthLabel})</span>
                      <span
                        className="opt6-pill-tag"
                        style={{
                          background: 'rgba(248, 113, 113, 0.18)',
                          border: '1px solid rgba(248, 113, 113, 0.48)',
                          color: '#fca5a5',
                        }}
                      >
                        BU Split
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                      <strong className="opt6-kpi-num" style={{ color: '#fca5a5' }}>
                        <CountUpNum value={currentMonthAttrition.totals.exits} />
                      </strong>
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: 800,
                          fontVariantNumeric: 'tabular-nums',
                          background: 'rgba(248, 113, 113, 0.16)',
                          border: '1px solid rgba(248, 113, 113, 0.4)',
                          color: '#f87171',
                        }}
                      >
                        <CountUpNum
                          value={currentMonthAttrition.totals.attritionPct}
                          decimals={1}
                          suffix="%"
                        />
                      </span>
                    </div>
                    <div className="opt6-kpi-sub" style={{ color: '#fca5a5' }}>
                      Click for BU split &amp; exits list
                    </div>
                  </div>
                </section>

<section data-motion="reveal">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                    <h2 style={{ margin: 0 }}>Manpower by Business Unit</h2>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <select
                        value={selectedHm}
                        onChange={(e) => setSelectedHm(e.target.value)}
                        aria-label="Filter Manpower by Hiring Manager"
                        className="opt6-toolbar-select"
                      >
                        <option value="all" style={{ background: '#0f172a', color: '#fff' }}>
                          Hiring Manager: All ({hiringManagerOptions.length})
                        </option>
                        {hiringManagerOptions.map((hm) => (
                          <option key={hm} value={hm} style={{ background: '#0f172a', color: '#fff' }}>
                            {hm}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setShowCvLess5Modal(true)}
                        className="opt6-toolbar-alert"
                        style={{
                          background: cvLess5Jobs.length > 0 ? 'rgba(239, 68, 68, 0.16)' : 'rgba(148, 163, 184, 0.12)',
                          border: cvLess5Jobs.length > 0 ? '1px solid rgba(239, 68, 68, 0.5)' : '1px solid rgba(148, 163, 184, 0.3)',
                          color: cvLess5Jobs.length > 0 ? '#fca5a5' : 'inherit',
                        }}
                      >
                        <span>Jobs with &lt; 5 CVs</span>
                        <span
                          style={{
                            padding: '1px 8px',
                            borderRadius: '999px',
                            background: cvLess5Jobs.length > 0 ? '#ef4444' : 'rgba(148, 163, 184, 0.25)',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: '11.5px',
                          }}
                        >
                          {fmt(cvLess5Jobs.length)}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="table-scroll">
                    <table className="bu-table">
                      <thead>
                        <tr>
                          <th>Business Unit</th>
                          <th className="n" style={{ minWidth: '132px' }}>Fulfillment %</th>
                          <th className="n">Open roles</th>
                          <th className="n">Total positions</th>
                          <th className="n">Yet to offer</th>
                          <th className="n">Offered</th>
                          <th className="n">Joined</th>
                          <th className="n">Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeUnit === 'overall' ? (
                          <>
                            {datasets.mu.businessUnits.map((b) => {
                              const mp = getFilteredBuManpower(b.label, datasets.mu.jobs, b.manpower);
                              return (
                                <Fragment key={`mu-${b.label}`}>
                                  <tr className={bu === b.label ? 'sel' : ''}>
                                    <td>
                                      <button type="button" className="link" onClick={() => { setBu(bu === b.label ? 'all' : b.label); setShowAll(false); }}>
                                        <BuChevron open={bu === b.label} />
                                        <span>{b.label}</span>
                                      </button>
                                    </td>
                                    <td className="n"><FulfillmentCell joined={mp.joined} offered={mp.offered} total={mp.total} /></td>
                                    <td className="n">{renderBuNum(mp.openRoles)}</td>
                                    <td className="n">{renderBuNum(mp.total)}</td>
                                    <td className="n"><MetricCellButton value={mp.yetToOffer} variant="yetToOffer" onClick={() => openBuModal(b.label, datasets.mu.jobs, 'yetToOffer')} /></td>
                                    <td className="n"><MetricCellButton value={mp.offered} variant="offered" onClick={() => openBuModal(b.label, datasets.mu.jobs, 'offered')} /></td>
                                    <td className="n"><MetricCellButton value={mp.joined} variant="joined" onClick={() => openBuModal(b.label, datasets.mu.jobs, 'joined')} /></td>
                                    <td className="n">{renderBuNum(mp.pending)}</td>
                                  </tr>
                                  {bu === b.label && (
                                    <BuJobsRow buLabel={b.label} allJobs={datasets.mu.jobs} onOpenJobModal={openJobModal} selectedHm={selectedHm} />
                                  )}
                                </Fragment>
                              );
                            })}
                            {muTotals && (
                              <tr
                                className="bu-subtotal-row mu-subtotal"
                                style={{
                                  fontWeight: 700,
                                  background: 'rgba(16, 185, 129, 0.18)',
                                  boxShadow: 'inset 4px 0 0 #10b981',
                                  borderTop: '1px solid rgba(16, 185, 129, 0.4)',
                                  borderBottom: '2px solid rgba(16, 185, 129, 0.45)',
                                }}
                              >
                                <td style={{ color: '#34d399', fontWeight: 800, letterSpacing: '0.02em' }}>
                                  Subtotal · Masters’ Union
                                </td>
                                <td className="n"><FulfillmentCell joined={muTotals.joined} offered={muTotals.offered} total={muTotals.total} isSubtotal /></td>
                                <td className="n" style={{ color: '#ecfdf5', fontWeight: 800 }}>{fmt(muTotals.openRoles)}</td>
                                <td className="n" style={{ color: '#ecfdf5', fontWeight: 800 }}>{fmt(muTotals.total)}</td>
                                <td className="n" style={{ color: '#c7d2fe', fontWeight: 800 }}>{fmt(muTotals.yetToOffer)}</td>
                                <td className="n" style={{ color: '#bae6fd', fontWeight: 800 }}>{fmt(muTotals.offered)}</td>
                                <td className="n" style={{ color: '#6ee7b7', fontWeight: 800 }}>{fmt(muTotals.joined)}</td>
                                <td className="n" style={{ color: '#34d399', fontWeight: 800 }}>{fmt(muTotals.pending)}</td>
                              </tr>
                            )}
                            {datasets.tetr.businessUnits.map((b) => {
                              const mp = getFilteredBuManpower(b.label, datasets.tetr.jobs, b.manpower);
                              return (
                                <Fragment key={`tetr-${b.label}`}>
                                  <tr className={bu === b.label ? 'sel' : ''}>
                                    <td>
                                      <button type="button" className="link" onClick={() => { setBu(bu === b.label ? 'all' : b.label); setShowAll(false); }}>
                                        <BuChevron open={bu === b.label} />
                                        <span>{b.label}</span>
                                      </button>
                                    </td>
                                    <td className="n"><FulfillmentCell joined={mp.joined} offered={mp.offered} total={mp.total} /></td>
                                    <td className="n">{renderBuNum(mp.openRoles)}</td>
                                    <td className="n">{renderBuNum(mp.total)}</td>
                                    <td className="n"><MetricCellButton value={mp.yetToOffer} variant="yetToOffer" onClick={() => openBuModal(b.label, datasets.tetr.jobs, 'yetToOffer')} /></td>
                                    <td className="n"><MetricCellButton value={mp.offered} variant="offered" onClick={() => openBuModal(b.label, datasets.tetr.jobs, 'offered')} /></td>
                                    <td className="n"><MetricCellButton value={mp.joined} variant="joined" onClick={() => openBuModal(b.label, datasets.tetr.jobs, 'joined')} /></td>
                                    <td className="n">{renderBuNum(mp.pending)}</td>
                                  </tr>
                                  {bu === b.label && (
                                    <BuJobsRow buLabel={b.label} allJobs={datasets.tetr.jobs} onOpenJobModal={openJobModal} selectedHm={selectedHm} />
                                  )}
                                </Fragment>
                              );
                            })}
                            {tetrTotals && (
                              <tr
                                className="bu-subtotal-row tetr-subtotal"
                                style={{
                                  fontWeight: 700,
                                  background: 'rgba(56, 189, 248, 0.18)',
                                  boxShadow: 'inset 4px 0 0 #38bdf8',
                                  borderTop: '1px solid rgba(56, 189, 248, 0.4)',
                                  borderBottom: '2px solid rgba(56, 189, 248, 0.45)',
                                }}
                              >
                                <td style={{ color: '#38bdf8', fontWeight: 800, letterSpacing: '0.02em' }}>
                                  Subtotal · TETR
                                </td>
                                <td className="n"><FulfillmentCell joined={tetrTotals.joined} offered={tetrTotals.offered} total={tetrTotals.total} isSubtotal /></td>
                                <td className="n" style={{ color: '#f0f9ff', fontWeight: 800 }}>{fmt(tetrTotals.openRoles)}</td>
                                <td className="n" style={{ color: '#f0f9ff', fontWeight: 800 }}>{fmt(tetrTotals.total)}</td>
                                <td className="n" style={{ color: '#c7d2fe', fontWeight: 800 }}>{fmt(tetrTotals.yetToOffer)}</td>
                                <td className="n" style={{ color: '#bae6fd', fontWeight: 800 }}>{fmt(tetrTotals.offered)}</td>
                                <td className="n" style={{ color: '#6ee7b7', fontWeight: 800 }}>{fmt(tetrTotals.joined)}</td>
                                <td className="n" style={{ color: '#38bdf8', fontWeight: 800 }}>{fmt(tetrTotals.pending)}</td>
                              </tr>
                            )}
                          </>
                        ) : (
                          data.businessUnits.map((b) => {
                            const mp = getFilteredBuManpower(b.label, data.jobs, b.manpower);
                            return (
                              <Fragment key={b.label}>
                                <tr className={bu === b.label ? 'sel' : ''}>
                                  <td>
                                    <button type="button" className="link" onClick={() => { setBu(bu === b.label ? 'all' : b.label); setShowAll(false); }}>
                                      <BuChevron open={bu === b.label} />
                                      <span>{b.label}</span>
                                    </button>
                                  </td>
                                  <td className="n"><FulfillmentCell joined={mp.joined} offered={mp.offered} total={mp.total} /></td>
                                  <td className="n">{renderBuNum(mp.openRoles)}</td>
                                  <td className="n">{renderBuNum(mp.total)}</td>
                                  <td className="n"><MetricCellButton value={mp.yetToOffer} variant="yetToOffer" onClick={() => openBuModal(b.label, data.jobs, 'yetToOffer')} /></td>
                                  <td className="n"><MetricCellButton value={mp.offered} variant="offered" onClick={() => openBuModal(b.label, data.jobs, 'offered')} /></td>
                                  <td className="n"><MetricCellButton value={mp.joined} variant="joined" onClick={() => openBuModal(b.label, data.jobs, 'joined')} /></td>
                                  <td className="n">{renderBuNum(mp.pending)}</td>
                                </tr>
                                {bu === b.label && (
                                  <BuJobsRow buLabel={b.label} allJobs={data.jobs} onOpenJobModal={openJobModal} selectedHm={selectedHm} />
                                )}
                              </Fragment>
                            );
                          })
                        )}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td>{activeUnit === 'overall' ? 'Grand Total (MU + TETR)' : `All ${currentMeta.label} Business Units`}</td>
                          <td className="n"><FulfillmentCell joined={allTotals.joined} offered={allTotals.offered} total={allTotals.total} isSubtotal /></td>
                          <td className="n">{fmt(allTotals.openRoles)}</td>
                          <td className="n">{fmt(allTotals.total)}</td>
                          <td className="n">{fmt(allTotals.yetToOffer)}</td>
                          <td className="n">{fmt(allTotals.offered)}</td>
                          <td className="n">{fmt(allTotals.joined)}</td>
                          <td className="n">{fmt(allTotals.pending)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </section>

                {/* Minimalist Underline View Switcher (Option 1) */}
                <div
                  role="tablist"
                  aria-label="Dashboard View Switcher"
                  className="opt1-tab-bar"
                >
                  {[
                    {
                      key: 'reports',
                      label: 'Reports',
                      badge: '5 Views',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 3v18h18" />
                          <path d="m7 15 4-4 3 3 5-6" />
                        </svg>
                      ),
                    },
                    {
                      key: 'compliance',
                      label: 'Compliance',
                      badge: 'SLA & Audit',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                      ),
                    },
                    {
                      key: 'daily',
                      label: 'Daily Report',
                      badge: 'Snapshot',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="18" rx="2" />
                          <path d="M16 2v4M8 2v4M3 10h18" />
                          <path d="M12 14v2.5l1.8 1.2" />
                        </svg>
                      ),
                    },
                    {
                      key: 'attrition',
                      label: 'Attrition',
                      badge: 'Exits & Retention',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <line x1="22" y1="11" x2="16" y2="11" />
                        </svg>
                      ),
                    },
                  ].map((tab) => {
                    const isActive = mainSectionTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setMainSectionTab(tab.key)}
                        className={`opt1-tab-btn${isActive ? ' active' : ''}`}
                      >
                        <span className="opt1-tab-icon">{tab.icon}</span>
                        <span className="opt1-tab-label">{tab.label}</span>
                        <span className="opt1-tab-badge">{tab.badge}</span>
                      </button>
                    );
                  })}
                </div>

                {mainSectionTab === 'reports' ? (
                  <>
                    <MomLineChart
                      series={data.momSeries || []}
                      selectedBu={bu}
                      onSelectPoint={openMomModal}
                    />

                    <RecruitmentFunnelAndBifurcationSection
                      funnelAnalytics={data.funnelAnalytics}
                      selectedBu={bu}
                    />

                    <CostAndRoiAnalyticsSection
                      costAnalytics={data.costAnalytics}
                      costAnalyticsOverall={
                        data.costAnalyticsOverall ||
                        datasets.mu?.costAnalyticsOverall ||
                        datasets.tetr?.costAnalyticsOverall
                      }
                      unitKey={activeUnit}
                      selectedBu={bu}
                    />

                    <ChannelAnalysisSection
                      channelBreakdown={data.channelBreakdown || {}}
                      channelBreakdownByBu={data.channelBreakdownByBu || {}}
                      currentChannelBreakdown={data.currentChannelBreakdown || {}}
                      currentChannelBreakdownByBu={data.currentChannelBreakdownByBu || {}}
                      channelEfficiencyOverall={data.channelEfficiencyOverall || {}}
                      channelEfficiencyOverallByBu={data.channelEfficiencyOverallByBu || {}}
                      channelEfficiencyMonthly={data.channelEfficiencyMonthly || {}}
                      channelEfficiencyMonthlyByBu={data.channelEfficiencyMonthlyByBu || {}}
                      channelMomSeries={data.channelMomSeries || []}
                      channelMomByBu={data.channelMomByBu || {}}
                      selectedBu={bu}
                    />

                    <RecruiterPerformanceSection
                      recruiterPerformance={data.recruiterPerformance}
                      recruiterPerformanceByBu={data.recruiterPerformanceByBu}
                      momSeries={data.momSeries || []}
                      selectedBu={bu}
                      onOpenCandidateModal={setModalData}
                    />
                  </>
                ) : mainSectionTab === 'compliance' ? (
                  <ComplianceSection
                    compliance={data.compliance || []}
                  />
                ) : mainSectionTab === 'attrition' ? (
                  <AttritionAnalyticsSection
                    attritionData={data.attrition}
                    momSeries={data.momSeries || []}
                    unitKey={activeUnit}
                    selectedBu={bu}
                  />
                ) : (
                  <DailyReportSection
                    dailyReport={data.dailyReport}
                  />
                )}

                {checks.length > 0 && (
                  <details className="checks">
                    <summary>{checks.length} {checks.length === 1 ? 'row needs' : 'rows need'} a look in the sheet</summary>

                    <ul>
                      {checks.map((c, i) => (
                        <li key={`${c.jobId}-${i}`}><span className="mono">{c.jobId}</span> · {c.businessUnit} · {c.issue}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            )}
          </main>

          <TotalPositionsModal
            open={showPositionsSplitModal}
            onClose={() => setShowPositionsSplitModal(false)}
            scopeBUs={scopeBUs}
            allJobs={data ? data.jobs : []}
            kpi={kpi}
            selectedBu={bu}
            selectedHm={selectedHm}
            unitTitle={currentMeta.title}
          />

          <PendingPositionsModal
            open={showPendingHealthModal}
            onClose={() => setShowPendingHealthModal(false)}
            scopeBUs={scopeBUs}
            allJobs={data ? data.jobs : []}
            kpi={kpi}
            selectedBu={bu}
            unitTitle={currentMeta.title}
          />

          <CvLess5Modal
            open={showCvLess5Modal}
            onClose={() => setShowCvLess5Modal(false)}
            jobs={cvLess5Jobs}
            selectedBu={bu}
            unitTitle={currentMeta.title}
          />
         <CurrentMonthAttritionModal
            open={showCurrentAttritionModal}
            onClose={() => setShowCurrentAttritionModal(false)}
            attritionSummary={currentMonthAttrition}
            selectedBu={bu}
            unitTitle={currentMeta.title}
          />
          <QuickSearchModal
            open={showQuickSearch}
            onClose={() => setShowQuickSearch(false)}
            data={data}
            hiringManagers={hiringManagerOptions}
            onSelectBu={(label) => {
              setBu(label);
              setShowAll(false);
            }}
            onSelectHm={(hm) => {
              setSelectedHm(hm);
            }}
            onSelectJob={(job) => {
              if (job.businessUnit) setBu(job.businessUnit);
              openJobModal(job, 'offered');
            }}
            onSelectTab={(tab) => setMainSectionTab(tab)}
            onOpenAttritionModal={() => setShowCurrentAttritionModal(true)}
          />
          {modalData && (
            <CandidateModal modalData={modalData} onClose={() => setModalData(null)} />
          )}
        </MotionShell>
      )}
    </AccessGate>
  );
}