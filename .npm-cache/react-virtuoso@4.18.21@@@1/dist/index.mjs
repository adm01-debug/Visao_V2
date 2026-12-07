import { jsx as G, jsxs as jt } from "react/jsx-runtime";
import E, { createElement as Kt } from "react";
import To from "react-dom";
const Ee = 0, Pt = 1, Qt = 2, _n = 4;
function In(t) {
  return () => t;
}
function Co(t) {
  t();
}
function ie(t, e) {
  return (n) => t(e(n));
}
function Sn(t, e) {
  return () => t(e);
}
function wo(t, e) {
  return (n) => t(e, n);
}
function Ke(t) {
  return t !== void 0;
}
function yo(...t) {
  return () => {
    t.map(Co);
  };
}
function te() {
}
function ke(t, e) {
  return e(t), t;
}
function bo(t, e) {
  return e(t);
}
function st(...t) {
  return t;
}
function Z(t, e) {
  return t(Pt, e);
}
function _(t, e) {
  t(Ee, e);
}
function je(t) {
  t(Qt);
}
function et(t) {
  return t(_n);
}
function B(t, e) {
  return Z(t, wo(e, Ee));
}
function kt(t, e) {
  const n = t(Pt, (o) => {
    n(), e(o);
  });
  return n;
}
function xn(t) {
  let e, n;
  return (o) => (r) => {
    e = r, n && clearTimeout(n), n = setTimeout(() => {
      o(e);
    }, t);
  };
}
function Nn(t, e) {
  return t === e;
}
function ot(t = Nn) {
  let e;
  return (n) => (o) => {
    t(e, o) || (e = o, n(o));
  };
}
function V(t) {
  return (e) => (n) => {
    t(n) && e(n);
  };
}
function k(t) {
  return (e) => ie(e, t);
}
function vt(t) {
  return (e) => () => {
    e(t);
  };
}
function v(t, ...e) {
  const n = Ro(...e);
  return ((o, r) => {
    switch (o) {
      case Qt:
        je(t);
        return;
      case Pt:
        return Z(t, n(r));
    }
  });
}
function Et(t, e) {
  return (n) => (o) => {
    n(e = t(e, o));
  };
}
function qt(t) {
  return (e) => (n) => {
    t > 0 ? t-- : e(n);
  };
}
function Vt(t) {
  let e = null, n;
  return (o) => (r) => {
    e = r, !n && (n = setTimeout(() => {
      n = void 0, o(e);
    }, t));
  };
}
function D(...t) {
  const e = Array.from({ length: t.length });
  let n = 0, o = null;
  const r = 2 ** t.length - 1;
  return t.forEach((s, i) => {
    const l = 2 ** i;
    Z(s, (u) => {
      const f = n;
      n |= l, e[i] = u, f !== r && n === r && o && (o(), o = null);
    });
  }), (s) => (i) => {
    const l = () => {
      s([i].concat(e));
    };
    n === r ? l() : o = l;
  };
}
function Ro(...t) {
  return (e) => t.reduceRight(bo, e);
}
function Ho(t) {
  let e, n;
  const o = () => e?.();
  return function(r, s) {
    switch (r) {
      case Pt:
        return s ? n === s ? void 0 : (o(), n = s, e = Z(t, s), e) : (o(), te);
      case Qt:
        o(), n = null;
        return;
    }
  };
}
function y(t) {
  let e = t;
  const n = K();
  return ((o, r) => {
    switch (o) {
      case Ee:
        e = r;
        break;
      case Pt: {
        r(e);
        break;
      }
      case _n:
        return e;
    }
    return n(o, r);
  });
}
function pt(t, e) {
  return ke(y(e), (n) => B(t, n));
}
function K() {
  const t = [];
  return ((e, n) => {
    switch (e) {
      case Ee:
        t.slice().forEach((o) => {
          o(n);
        });
        return;
      case Qt:
        t.splice(0);
        return;
      case Pt:
        return t.push(n), () => {
          const o = t.indexOf(n);
          o > -1 && t.splice(o, 1);
        };
    }
  });
}
function Ct(t) {
  return ke(K(), (e) => B(t, e));
}
const Eo = { singleton: !0 };
function q(t, e = [], n = Eo) {
  const { singleton: o } = n;
  return {
    constructor: t,
    dependencies: e,
    id: ko(),
    singleton: o
  };
}
const ko = () => /* @__PURE__ */ Symbol("id");
function Lo(t) {
  const e = /* @__PURE__ */ new Map(), n = ({ constructor: o, dependencies: r, id: s, singleton: i }) => {
    if (i && e.has(s))
      return e.get(s);
    const l = o(r.map((u) => n(u)));
    return i && e.set(s, l), l;
  };
  return n(t);
}
function dt(...t) {
  const e = K(), n = Array.from({ length: t.length });
  let o = 0;
  const r = 2 ** t.length - 1;
  return t.forEach((s, i) => {
    const l = 2 ** i;
    Z(s, (u) => {
      n[i] = u, o |= l, o === r && _(e, n);
    });
  }), function(s, i) {
    switch (s) {
      case Qt: {
        je(e);
        return;
      }
      case Pt:
        return o === r && i(n), Z(e, i);
    }
  };
}
function W(t, e = Nn) {
  return v(t, ot(e));
}
function be(...t) {
  return function(e, n) {
    switch (e) {
      case Qt:
        return;
      case Pt:
        return yo(...t.map((o) => Z(o, n)));
    }
  };
}
const gt = {
  /** Detailed debugging information including item measurements */
  DEBUG: 0,
  /** General informational messages */
  INFO: 1,
  /** Warning messages for potential issues */
  WARN: 2,
  /** Error messages for failures (default level) */
  ERROR: 3
}, Oo = {
  [gt.DEBUG]: "debug",
  [gt.ERROR]: "error",
  [gt.INFO]: "log",
  [gt.WARN]: "warn"
}, zo = () => typeof globalThis > "u" ? window : globalThis, Gt = q(
  () => {
    const t = y(gt.ERROR);
    return {
      log: y((n, o, r = gt.INFO) => {
        const s = zo().VIRTUOSO_LOG_LEVEL ?? et(t);
        r >= s && console[Oo[r]](
          "%creact-virtuoso: %c%s %o",
          "color: #0253b3; font-weight: bold",
          "color: initial",
          n,
          o
        );
      }),
      logLevel: t
    };
  },
  [],
  { singleton: !0 }
);
function Bo(t) {
  return "self" in t ? t.document.documentElement : t;
}
function Dn(t) {
  const e = Bo(t);
  return e.ownerDocument.defaultView.getComputedStyle(e).direction === "rtl";
}
function Dt(t, e) {
  return Dn(t) ? -e : e;
}
function vn(t, e) {
  return Dn(t) ? -e : e;
}
function Ft(t, e, n) {
  return qe(t, e, n).callbackRef;
}
function qe(t, e, n) {
  const o = E.useRef(null);
  let r = (i) => {
  };
  const s = E.useMemo(() => typeof ResizeObserver < "u" ? new ResizeObserver((i) => {
    const l = () => {
      const u = i[0].target;
      u.offsetParent !== null && t(u);
    };
    n ? l() : requestAnimationFrame(l);
  }) : null, [t, n]);
  return r = (i) => {
    i && e ? (s?.observe(i), o.current = i) : (o.current && s?.unobserve(o.current), o.current = null);
  }, { callbackRef: r, ref: o };
}
function $n(t, e, n, o, r, s, i, l, u) {
  const f = E.useCallback(
    (d) => {
      const g = Fo(d.children, e, l ? "offsetWidth" : "offsetHeight", r);
      let h = d.parentElement;
      for (; h.dataset.virtuosoScroller === void 0; )
        h = h.parentElement;
      const m = h.lastElementChild?.dataset.viewportType === "window";
      let x;
      m && (x = h.ownerDocument.defaultView);
      const R = i ? l ? i.scrollWidth : i.scrollHeight : m ? l ? x.document.documentElement.scrollWidth : x.document.documentElement.scrollHeight : l ? h.scrollWidth : h.scrollHeight, I = i ? l ? i.offsetWidth : i.offsetHeight : m ? l ? x.innerWidth : x.innerHeight : l ? h.offsetWidth : h.offsetHeight, T = i ? l ? Dt(i, i.scrollLeft) : i.scrollTop : m ? l ? Dt(x, x.scrollX || x.document.documentElement.scrollLeft) : x.scrollY || x.document.documentElement.scrollTop : l ? Dt(h, h.scrollLeft) : h.scrollTop;
      o({
        scrollHeight: R,
        scrollTop: Math.max(T, 0),
        viewportHeight: I
      }), s?.(
        l ? Tn("column-gap", getComputedStyle(d).columnGap, r) : Tn("row-gap", getComputedStyle(d).rowGap, r)
      ), g !== null && t(g);
    },
    [t, e, r, s, i, o, l]
  );
  return qe(f, n, u);
}
function Fo(t, e, n, o) {
  const r = t.length;
  if (r === 0)
    return null;
  const s = [];
  for (let i = 0; i < r; i++) {
    const l = t.item(i);
    if (l.dataset.index === void 0)
      continue;
    const u = parseInt(l.dataset.index, 10), f = parseFloat(l.dataset.knownSize), d = e(l, n);
    if (d === 0 && o("Zero-sized element, this should not happen", { child: l }, gt.ERROR), d === f)
      continue;
    const g = s[s.length - 1];
    s.length === 0 || g.size !== d || g.endIndex !== u - 1 ? s.push({ endIndex: u, size: d, startIndex: u }) : s[s.length - 1].endIndex++;
  }
  return s;
}
function Tn(t, e, n) {
  return e !== "normal" && e?.endsWith("px") !== !0 && n(`${t} was not resolved to pixel value correctly`, e, gt.WARN), e === "normal" ? 0 : parseInt(e ?? "0", 10);
}
const Le = typeof document > "u" ? E.useEffect : E.useLayoutEffect;
function Ge(t) {
  return t?.currentCSSZoom ?? 1;
}
function Ht(t, e) {
  return e === 1 ? t : Math.round(t * e * 64) / 64;
}
function le(t, e, n = t.parentElement) {
  return Ht(t.getBoundingClientRect()[e], 1 / Ge(n));
}
function Lt(t, e, n = t.parentElement) {
  return Math.round(le(t, e, n));
}
function Ye(t, e, n) {
  const o = E.useRef(null), r = E.useCallback(
    (u) => {
      if (!u?.offsetParent)
        return;
      const f = u.getBoundingClientRect(), d = Ge(u);
      let g, h, m;
      if (e) {
        const x = e.getBoundingClientRect(), R = f.top - x.top;
        h = Ge(e), m = Ht(x.height - Math.max(0, R), 1 / d), g = Ht(R, 1 / h) + e.scrollTop;
      } else {
        const x = i.current.ownerDocument.defaultView;
        h = 1, m = Ht(x.innerHeight - Math.max(0, f.top), 1 / d), g = f.top + x.scrollY;
      }
      o.current = {
        listHeight: Ht(f.height, 1 / d),
        offsetTop: g,
        visibleHeight: m,
        visibleWidth: Ht(f.width, 1 / d),
        zoomRatio: h / d
      }, t(o.current);
    },
    // oxlint-disable-next-line exhaustive-deps
    [t, e]
  ), { callbackRef: s, ref: i } = qe(r, !0, n), l = E.useCallback(() => {
    r(i.current);
  }, [r, i]);
  return E.useEffect(() => {
    if (e) {
      e.addEventListener("scroll", l);
      const f = new ResizeObserver(() => {
        requestAnimationFrame(l);
      });
      return f.observe(e), () => {
        e.removeEventListener("scroll", l), f.unobserve(e);
      };
    }
    const u = i.current?.ownerDocument.defaultView;
    return u?.addEventListener("scroll", l), u?.addEventListener("resize", l), () => {
      u?.removeEventListener("scroll", l), u?.removeEventListener("resize", l);
    };
  }, [l, e, i]), s;
}
const It = q(
  () => {
    const t = K(), e = K(), n = y(0), o = K(), r = K(), s = y(0), i = K(), l = K(), u = y(0), f = y(0), d = y(0), g = y(0), h = K(), m = K(), x = y(!1), R = y(!1), I = y(!1);
    return B(
      v(
        t,
        k(({ scrollTop: T }) => T)
      ),
      e
    ), B(
      v(
        t,
        k(({ scrollHeight: T }) => T)
      ),
      l
    ), B(e, s), {
      deviation: n,
      deviationCommitted: o,
      fixedFooterHeight: d,
      fixedHeaderHeight: f,
      footerHeight: g,
      headerHeight: u,
      horizontalDirection: R,
      scrollBy: m,
      // input
      scrollContainerState: t,
      scrollHeight: l,
      scrollingInProgress: x,
      // signals
      scrollTo: h,
      scrollTop: e,
      skipAnimationFrameInResizeObserver: I,
      smoothScrollTargetReached: r,
      // state
      statefulScrollTop: s,
      viewportHeight: i
    };
  },
  [],
  { singleton: !0 }
), ce = { lvl: 0 };
function Un(t, e) {
  const n = t.length;
  if (n === 0)
    return [];
  let { index: o, value: r } = e(t[0]);
  const s = [];
  for (let i = 1; i < n; i++) {
    const { index: l, value: u } = e(t[i]);
    s.push({ end: l - 1, start: o, value: r }), o = l, r = u;
  }
  return s.push({ end: 1 / 0, start: o, value: r }), s;
}
function J(t) {
  return t === ce;
}
function ue(t, e) {
  if (!J(t))
    return e === t.k ? t.v : e < t.k ? ue(t.l, e) : ue(t.r, e);
}
function Ot(t, e, n = "k") {
  if (J(t))
    return [-1 / 0, void 0];
  if (Number(t[n]) === e)
    return [t.k, t.v];
  if (Number(t[n]) < e) {
    const o = Ot(t.r, e, n);
    return o[0] === -1 / 0 ? [t.k, t.v] : o;
  }
  return Ot(t.l, e, n);
}
function xt(t, e, n) {
  return J(t) ? qn(e, n, 1) : e === t.k ? ht(t, { k: e, v: n }) : e < t.k ? Cn(ht(t, { l: xt(t.l, e, n) })) : Cn(ht(t, { r: xt(t.r, e, n) }));
}
function $t() {
  return ce;
}
function Xt(t, e, n) {
  if (J(t))
    return [];
  const o = Ot(t, e)[0];
  return Mo(_e(t, o, n));
}
function Ae(t, e) {
  if (J(t))
    return ce;
  const { k: n, l: o, r } = t;
  if (e === n) {
    if (J(o))
      return r;
    if (J(r))
      return o;
    const [s, i] = jn(o);
    return we(ht(t, { k: s, l: Kn(o), v: i }));
  }
  return e < n ? we(ht(t, { l: Ae(o, e) })) : we(ht(t, { r: Ae(r, e) }));
}
function Ut(t) {
  return J(t) ? [] : [...Ut(t.l), { k: t.k, v: t.v }, ...Ut(t.r)];
}
function _e(t, e, n) {
  if (J(t))
    return [];
  const { k: o, l: r, r: s, v: i } = t;
  let l = [];
  return o > e && (l = l.concat(_e(r, e, n))), o >= e && o <= n && l.push({ k: o, v: i }), o <= n && (l = l.concat(_e(s, e, n))), l;
}
function we(t) {
  const { l: e, lvl: n, r: o } = t;
  if (o.lvl >= n - 1 && e.lvl >= n - 1)
    return t;
  if (n > o.lvl + 1) {
    if (Fe(e))
      return Yn(ht(t, { lvl: n - 1 }));
    if (!J(e) && !J(e.r))
      return ht(e.r, {
        l: ht(e, { r: e.r.l }),
        lvl: n,
        r: ht(t, {
          l: e.r.r,
          lvl: n - 1
        })
      });
    throw new Error("Unexpected empty nodes");
  }
  if (Fe(t))
    return Ne(ht(t, { lvl: n - 1 }));
  if (!J(o) && !J(o.l)) {
    const r = o.l, s = Fe(r) ? o.lvl - 1 : o.lvl;
    return ht(r, {
      l: ht(t, {
        lvl: n - 1,
        r: r.l
      }),
      lvl: r.lvl + 1,
      r: Ne(ht(o, { l: r.r, lvl: s }))
    });
  }
  throw new Error("Unexpected empty nodes");
}
function ht(t, e) {
  return qn(
    e.k === void 0 ? t.k : e.k,
    e.v === void 0 ? t.v : e.v,
    e.lvl === void 0 ? t.lvl : e.lvl,
    e.l === void 0 ? t.l : e.l,
    e.r === void 0 ? t.r : e.r
  );
}
function Kn(t) {
  return J(t.r) ? t.l : we(ht(t, { r: Kn(t.r) }));
}
function Fe(t) {
  return J(t) || t.lvl > t.r.lvl;
}
function jn(t) {
  return J(t.r) ? [t.k, t.v] : jn(t.r);
}
function qn(t, e, n, o = ce, r = ce) {
  return { k: t, l: o, lvl: n, r, v: e };
}
function Cn(t) {
  return Ne(Yn(t));
}
function Yn(t) {
  const { l: e } = t;
  return !J(e) && e.lvl === t.lvl ? ht(e, { r: ht(t, { l: e.r }) }) : t;
}
function Ne(t) {
  const { lvl: e, r: n } = t;
  return !J(n) && !J(n.r) && n.lvl === e && n.r.lvl === e ? ht(n, { l: ht(t, { r: n.l }), lvl: e + 1 }) : t;
}
function Mo(t) {
  return Un(t, ({ k: e, v: n }) => ({ index: e, value: n }));
}
function Zn(t, e) {
  return !!(t && t.startIndex === e.startIndex && t.endIndex === e.endIndex);
}
function Jt(t, e) {
  return !!(t && t[0] === e[0] && t[1] === e[1]);
}
const Ze = q(
  () => ({ recalcInProgress: y(!1) }),
  [],
  { singleton: !0 }
);
function Xn(t, e, n) {
  return t[Re(t, e, n)];
}
function Re(t, e, n, o = 0) {
  let r = t.length - 1;
  for (; o <= r; ) {
    const s = Math.floor((o + r) / 2), i = t[s], l = n(i, e);
    if (l === 0)
      return s;
    if (l === -1) {
      if (r - o < 2)
        return s - 1;
      r = s - 1;
    } else {
      if (r === o)
        return s;
      o = s + 1;
    }
  }
  throw new Error(`Failed binary finding record in array - ${t.join(",")}, searched for ${e}`);
}
function Vo(t, e, n, o) {
  const r = Re(t, e, o), s = Re(t, n, o, r);
  return t.slice(r, s + 1);
}
function Oe(t) {
  return !J(t.groupOffsetTree);
}
function Xe({ index: t }, e) {
  return e === t ? 0 : e < t ? -1 : 1;
}
function wn() {
  return {
    groupIndices: [],
    groupOffsetTree: $t(),
    lastIndex: 0,
    lastOffset: 0,
    lastSize: 0,
    offsetTree: [],
    sizeTree: $t()
  };
}
function Wo(t, e) {
  let n = J(t) ? 0 : 1 / 0;
  for (const o of e) {
    const { endIndex: r, size: s, startIndex: i } = o;
    if (n = Math.min(n, i), J(t)) {
      t = xt(t, 0, s);
      continue;
    }
    const l = Xt(t, i - 1, r + 1);
    if (l.some($o(o)))
      continue;
    let u = !1, f = !1;
    for (const { end: d, start: g, value: h } of l)
      u ? (r >= g || s === h) && (t = Ae(t, g)) : (f = h !== s, u = !0), d > r && r >= g && h !== s && (t = xt(t, r + 1, h));
    f && (t = xt(t, i, s));
  }
  return [t, n];
}
function Po(t) {
  return t.groupIndex !== void 0;
}
function Go({ offset: t }, e) {
  return e === t ? 0 : e < t ? -1 : 1;
}
function ae(t, e, n) {
  if (e.length === 0)
    return 0;
  const { index: o, offset: r, size: s } = Xn(e, t, Xe), i = t - o, l = s * i + (i - 1) * n + r;
  return l > 0 ? l + n : l;
}
function Jn(t, e) {
  if (!Oe(e))
    return t;
  let n = 0;
  for (; e.groupIndices[n] <= t + n; )
    n++;
  return t + n;
}
function Qn(t, e, n) {
  if (Po(t))
    return e.groupIndices[t.groupIndex] + 1;
  const o = t.index === "LAST" ? n : t.index;
  let r = Jn(o, e);
  return r = Math.max(0, Math.min(n, r)), r;
}
function Ao(t, e, n, o = 0) {
  return o > 0 && (e = Math.max(e, Xn(t, o, Xe).offset)), Un(Vo(t, e, n, Go), Do);
}
function _o(t, [e, n, o, r]) {
  e.length > 0 && o("received item sizes", e, gt.DEBUG);
  const s = t.sizeTree;
  let i = s, l = 0;
  if (n.length > 0 && J(s) && e.length === 2) {
    const h = e[0].size, m = e[1].size;
    i = n.reduce((x, R) => xt(xt(x, R, h), R + 1, m), i);
  } else
    [i, l] = Wo(i, e);
  if (i === s)
    return t;
  const { lastIndex: u, lastOffset: f, lastSize: d, offsetTree: g } = De(t.offsetTree, l, i, r);
  return {
    groupIndices: n,
    groupOffsetTree: n.reduce((h, m) => xt(h, m, ae(m, g, r)), $t()),
    lastIndex: u,
    lastOffset: f,
    lastSize: d,
    offsetTree: g,
    sizeTree: i
  };
}
function No(t) {
  return Ut(t).map(({ k: e, v: n }, o, r) => {
    const s = r[o + 1];
    return { endIndex: s === void 0 ? 1 / 0 : s.k - 1, size: n, startIndex: e };
  });
}
function yn(t, e) {
  let n = 0, o = 0;
  for (; n < t; )
    n += e[o + 1] - e[o] - 1, o++;
  return o - (n === t ? 0 : 1);
}
function De(t, e, n, o) {
  let r = t, s = 0, i = 0, l = 0, u = 0;
  if (e === 0)
    r = [];
  else {
    u = Re(r, e - 1, Xe), l = r[u].offset;
    const d = Ot(n, e - 1);
    s = d[0], i = d[1], r.length && r[u].size === Ot(n, e)[1] && (u -= 1), r = r.slice(0, u + 1);
  }
  for (const { start: f, value: d } of Xt(n, e, 1 / 0)) {
    const g = f - s, h = g * i + l + g * o;
    r.push({
      index: f,
      offset: h,
      size: d
    }), s = f, l = h, i = d;
  }
  return {
    lastIndex: s,
    lastOffset: l,
    lastSize: i,
    offsetTree: r
  };
}
function Do(t) {
  return { index: t.index, value: t };
}
function $o(t) {
  const { endIndex: e, size: n, startIndex: o } = t;
  return (r) => r.start === o && (r.end === e || r.end === 1 / 0) && r.value === n;
}
const Uo = {
  offsetHeight: "height",
  offsetWidth: "width"
}, Mt = q(
  ([{ log: t }, { recalcInProgress: e }]) => {
    const n = K(), o = K(), r = pt(o, 0), s = K(), i = K(), l = y(0), u = y([]), f = y(void 0), d = y(void 0), g = y(void 0), h = y(void 0), m = y((a, p) => Lt(a, Uo[p])), x = y(void 0), R = y(0), I = wn(), T = K(), c = pt(
      v(
        be(n, T),
        D(u, t, R),
        Et((a, [p, ...b]) => {
          if (p === null) {
            const [O] = b;
            return {
              ...wn(),
              groupIndices: O,
              groupOffsetTree: O.reduce((z, F, N) => xt(z, F, N), $t())
            };
          }
          return _o(a, [p, ...b]);
        }, I),
        ot()
      ),
      I
    ), C = pt(
      v(
        u,
        ot(),
        Et((a, p) => ({ current: p, prev: a.current }), {
          current: [],
          prev: []
        }),
        k(({ prev: a }) => a)
      ),
      []
    );
    B(
      v(
        u,
        V((a) => a.length > 0),
        D(c, R),
        k(([a, p, b]) => {
          const O = a.reduce((z, F, N) => xt(z, F, ae(F, p.offsetTree, b) || N), $t());
          return {
            ...p,
            groupIndices: a,
            groupOffsetTree: O
          };
        })
      ),
      c
    ), B(
      v(
        o,
        D(c),
        V(([a, { lastIndex: p }]) => a < p),
        k(([a, { lastIndex: p, lastSize: b }]) => [
          {
            endIndex: p,
            size: b,
            startIndex: a
          }
        ])
      ),
      n
    ), B(f, d);
    const S = pt(
      v(
        f,
        k((a) => a === void 0)
      ),
      !0
    );
    B(
      v(
        d,
        V((a) => a !== void 0 && J(et(c).sizeTree)),
        k((a) => {
          const p = et(g), b = et(u).length > 0;
          return p !== void 0 && p !== 0 ? b ? [
            { endIndex: 0, size: p, startIndex: 0 },
            { endIndex: 1, size: a, startIndex: 1 }
          ] : [] : [{ endIndex: 0, size: a, startIndex: 0 }];
        })
      ),
      n
    ), B(
      v(
        h,
        V((a) => a !== void 0 && a.length > 0 && J(et(c).sizeTree)),
        k((a) => {
          const p = [];
          let b = a[0], O = 0;
          for (let z = 1; z < a.length; z++) {
            const F = a[z];
            F !== b && (p.push({
              endIndex: z - 1,
              size: b,
              startIndex: O
            }), b = F, O = z);
          }
          return p.push({
            endIndex: a.length - 1,
            size: b,
            startIndex: O
          }), p;
        })
      ),
      n
    ), B(
      v(
        u,
        D(g, d),
        V(([, a, p]) => a !== void 0 && p !== void 0),
        k(([a, p, b]) => {
          const O = [];
          for (let z = 0; z < a.length; z++) {
            const F = a[z], N = a[z + 1];
            O.push({
              startIndex: F,
              endIndex: F,
              size: p
            }), N !== void 0 && O.push({
              startIndex: F + 1,
              endIndex: N - 1,
              size: b
            });
          }
          return O;
        })
      ),
      n
    );
    const w = Ct(
      v(
        n,
        D(c),
        Et(
          ({ sizes: a }, [p, b]) => ({
            changed: b !== a,
            sizes: b
          }),
          { changed: !1, sizes: I }
        ),
        k((a) => a.changed)
      )
    );
    Z(
      v(
        l,
        Et(
          (a, p) => ({ diff: a.prev - p, prev: p }),
          { diff: 0, prev: 0 }
        ),
        k((a) => a.diff)
      ),
      (a) => {
        const { groupIndices: p } = et(c);
        if (a > 0)
          _(e, !0), _(s, a + yn(a, p));
        else if (a < 0) {
          const b = et(C);
          b.length > 0 && (a -= yn(-a, b)), _(i, a);
        }
      }
    ), Z(v(l, D(t)), ([a, p]) => {
      a < 0 && p(
        "`firstItemIndex` prop should not be set to less than zero. If you don't know the total count, just use a very high value",
        { firstItemIndex: l },
        gt.ERROR
      );
    });
    const L = Ct(s);
    B(
      v(
        s,
        D(c),
        k(([a, p]) => {
          const b = p.groupIndices.length > 0, O = [], z = p.lastSize;
          if (b) {
            const F = ue(p.sizeTree, 0);
            let N = 0, X = 0;
            for (; N < a; ) {
              const Y = p.groupIndices[X], it = p.groupIndices.length === X + 1 ? 1 / 0 : p.groupIndices[X + 1] - Y - 1;
              O.push({
                endIndex: Y,
                size: F,
                startIndex: Y
              }), O.push({
                endIndex: Y + 1 + it - 1,
                size: z,
                startIndex: Y + 1
              }), X++, N += it + 1;
            }
            const M = Ut(p.sizeTree);
            return N !== a && M.shift(), M.reduce(
              (Y, { k: it, v: ct }) => {
                let mt = Y.ranges;
                return Y.prevSize !== 0 && (mt = [
                  ...Y.ranges,
                  {
                    endIndex: it + a - 1,
                    size: Y.prevSize,
                    startIndex: Y.prevIndex
                  }
                ]), {
                  prevIndex: it + a,
                  prevSize: ct,
                  ranges: mt
                };
              },
              {
                prevIndex: a,
                prevSize: 0,
                ranges: O
              }
            ).ranges;
          }
          return Ut(p.sizeTree).reduce(
            (F, { k: N, v: X }) => ({
              prevIndex: N + a,
              prevSize: X,
              ranges: [...F.ranges, { endIndex: N + a - 1, size: F.prevSize, startIndex: F.prevIndex }]
            }),
            {
              prevIndex: 0,
              prevSize: z,
              ranges: []
            }
          ).ranges;
        })
      ),
      n
    );
    const P = Ct(
      v(
        i,
        D(c, R),
        k(([a, { offsetTree: p }, b]) => {
          const O = -a;
          return ae(O, p, b);
        })
      )
    );
    return B(
      v(
        i,
        D(c, R),
        k(([a, p, b]) => {
          if (p.groupIndices.length > 0) {
            if (J(p.sizeTree))
              return p;
            let F = $t();
            const N = et(C);
            let X = 0, M = 0, ft = 0;
            for (; X < -a; ) {
              ft = N[M];
              const it = N[M + 1] - ft - 1;
              M++, X += it + 1;
            }
            if (F = Ut(p.sizeTree).reduce((it, { k: ct, v: mt }) => xt(it, Math.max(0, ct + a), mt), F), X !== -a) {
              const it = ue(p.sizeTree, ft);
              F = xt(F, 0, it);
              const ct = Ot(p.sizeTree, -a + 1)[1];
              F = xt(F, 1, ct);
            }
            return {
              ...p,
              sizeTree: F,
              ...De(p.offsetTree, 0, F, b)
            };
          }
          const z = Ut(p.sizeTree).reduce((F, { k: N, v: X }) => xt(F, Math.max(0, N + a), X), $t());
          return {
            ...p,
            sizeTree: z,
            ...De(p.offsetTree, 0, z, b)
          };
        })
      ),
      c
    ), {
      beforeUnshiftWith: L,
      // input
      data: x,
      defaultItemSize: d,
      firstItemIndex: l,
      fixedItemSize: f,
      fixedGroupSize: g,
      gap: R,
      groupIndices: u,
      heightEstimates: h,
      itemSize: m,
      listRefresh: w,
      resetSizes: T,
      shiftWith: i,
      shiftWithOffset: P,
      sizeRanges: n,
      // output
      sizes: c,
      statefulTotalCount: r,
      totalCount: o,
      trackItemSizes: S,
      unshiftWith: s
    };
  },
  st(Gt, Ze),
  { singleton: !0 }
);
function Ko(t) {
  return t.reduce(
    (e, n) => (e.groupIndices.push(e.totalCount), e.totalCount += n + 1, e),
    {
      groupIndices: [],
      totalCount: 0
    }
  );
}
const to = q(
  ([{ groupIndices: t, resetSizes: e, sizeRanges: n, sizes: o, statefulTotalCount: r, totalCount: s, trackItemSizes: i }, { headerHeight: l, scrollTop: u }]) => {
    const f = K(), d = K(), g = Ct(v(f, k(Ko))), h = pt(
      v(
        n,
        D(r, t),
        V(([, m, x]) => m > x.length),
        vt(!0)
      ),
      !1
    );
    return B(
      v(
        g,
        Et(([, m], x) => [m, x], [
          { groupIndices: [], totalCount: 0 },
          { groupIndices: [], totalCount: 0 }
        ]),
        D(o, i, h),
        V(([[m, x], { sizeTree: R }, I, T]) => {
          const c = m.groupIndices.length > 0 && m.totalCount === m.groupIndices.length, C = x.totalCount > x.groupIndices.length;
          return I && !T && c && C && !J(R);
        }),
        vt(null)
      ),
      e
    ), B(
      v(
        g,
        k((m) => m.totalCount)
      ),
      s
    ), B(
      v(
        g,
        k((m) => m.groupIndices)
      ),
      t
    ), B(
      v(
        dt(u, o, l),
        V(([m, x]) => Oe(x)),
        k(([m, x, R]) => Ot(x.groupOffsetTree, Math.max(m - R, 0), "v")[0]),
        ot(),
        k((m) => [m])
      ),
      d
    ), { groupCounts: f, topItemsIndexes: d };
  },
  st(Mt, It)
), At = q(
  ([{ log: t }]) => {
    const e = y(!1), n = Ct(
      v(
        e,
        V((o) => o),
        ot()
      )
    );
    return Z(e, (o) => {
      o && et(t)("props updated", {}, gt.DEBUG);
    }), { didMount: n, propsReady: e };
  },
  st(Gt),
  { singleton: !0 }
), jo = typeof document < "u" && "scrollBehavior" in document.documentElement.style;
function eo(t) {
  const e = typeof t == "number" ? { index: t } : { ...t };
  return e.align || (e.align = "start"), (!e.behavior || !jo) && (e.behavior = "auto"), e.offset === void 0 && (e.offset = 0), e;
}
const he = q(
  ([
    { gap: t, listRefresh: e, sizes: n, totalCount: o },
    {
      fixedFooterHeight: r,
      fixedHeaderHeight: s,
      footerHeight: i,
      headerHeight: l,
      scrollingInProgress: u,
      scrollTo: f,
      smoothScrollTargetReached: d,
      viewportHeight: g
    },
    { log: h }
  ]) => {
    const m = K(), x = K(), R = y(0);
    let I = null, T = null, c = null;
    function C() {
      I !== null && (I(), I = null), c !== null && (c(), c = null), T && (clearTimeout(T), T = null), _(u, !1);
    }
    return B(
      v(
        m,
        D(n, g, o, R, l, i, h),
        D(t, s, r),
        k(
          ([
            [S, w, L, P, a, p, b, O],
            z,
            F,
            N
          ]) => {
            const X = eo(S), { align: M, behavior: ft, offset: Y } = X, it = P - 1, ct = Qn(X, w, it);
            let mt = ae(ct, w.offsetTree, z) + p;
            M === "end" ? (mt += F + Ot(w.sizeTree, ct)[1] - L + N, ct === it && (mt += b)) : M === "center" ? mt += (F + Ot(w.sizeTree, ct)[1] - L + N) / 2 : mt -= a, Y !== void 0 && Y !== 0 && (mt += Y);
            const zt = (Rt) => {
              C(), Rt ? (O("retrying to scroll to", { location: S }, gt.DEBUG), _(m, S)) : (_(x, !0), O("list did not change, scroll successful", {}, gt.DEBUG));
            };
            if (C(), ft === "smooth") {
              let Rt = !1;
              c = Z(e, (wt) => {
                Rt = Rt || wt;
              }), I = kt(d, () => {
                zt(Rt);
              });
            } else
              I = kt(v(e, qo(150)), zt);
            return T = setTimeout(() => {
              C();
            }, 1200), _(u, !0), O("scrolling from index to", { behavior: ft, index: ct, top: mt }, gt.DEBUG), { behavior: ft, top: mt };
          }
        )
      ),
      f
    ), {
      scrollTargetReached: x,
      scrollToIndex: m,
      topListHeight: R
    };
  },
  st(Mt, It, Gt),
  { singleton: !0 }
);
function qo(t) {
  return (e) => {
    const n = setTimeout(() => {
      e(!1);
    }, t);
    return (o) => {
      o && (e(!0), clearTimeout(n));
    };
  };
}
function Je(t, e) {
  t === 0 ? e() : requestAnimationFrame(() => {
    Je(t - 1, e);
  });
}
function Qe(t, e) {
  if (t === void 0)
    return 0;
  const n = e - 1, o = typeof t == "number" ? t : t.index === "LAST" ? n : t.index;
  return Math.max(0, Math.min(o, n));
}
function $e(t) {
  return t === void 0 ? !0 : typeof t == "number" ? t === 0 : t.index === 0 && (t.align === void 0 || t.align === "start") && (t.offset === void 0 || t.offset === 0);
}
const pe = q(
  ([{ defaultItemSize: t, listRefresh: e, sizes: n }, { scrollTop: o }, { scrollTargetReached: r, scrollToIndex: s }, { didMount: i }]) => {
    const l = y(!0), u = y(0), f = y(!0);
    return B(
      v(
        i,
        D(u),
        V(([d, g]) => !$e(g)),
        vt(!1)
      ),
      l
    ), B(
      v(
        i,
        D(u),
        V(([d, g]) => !$e(g)),
        vt(!1)
      ),
      f
    ), Z(
      v(
        dt(e, i),
        D(l, n, t, f),
        V(([[, d], g, { sizeTree: h }, m, x]) => d && (!J(h) || Ke(m)) && !g && !x),
        D(u)
      ),
      ([, d]) => {
        if (d === void 0) {
          _(l, !0), _(f, !0);
          return;
        }
        kt(r, () => {
          _(f, !0);
        }), Je(4, () => {
          kt(o, () => {
            _(l, !0);
          }), _(s, d);
        });
      }
    ), {
      initialItemFinalLocationReached: f,
      initialTopMostItemIndex: u,
      scrolledToInitialItem: l
    };
  },
  st(Mt, It, he, At),
  { singleton: !0 }
);
function no(t, e) {
  return Math.abs(t - e) < 1.01;
}
const de = "up", re = "down", Yo = "none", Zo = {
  atBottom: !1,
  notAtBottomBecause: "NOT_SHOWING_LAST_ITEM",
  state: {
    offsetBottom: 0,
    scrollHeight: 0,
    scrollTop: 0,
    viewportHeight: 0
  }
}, Xo = 0, ge = q(([{ footerHeight: t, headerHeight: e, scrollBy: n, scrollContainerState: o, scrollTop: r, viewportHeight: s }]) => {
  const i = y(!1), l = y(!0), u = K(), f = K(), d = y(4), g = y(Xo), h = pt(
    v(
      be(v(W(r), qt(1), vt(!0)), v(W(r), qt(1), vt(!1), xn(100))),
      ot()
    ),
    !1
  ), m = pt(
    v(be(v(n, vt(!0)), v(n, vt(!1), xn(200))), ot()),
    !1
  );
  B(
    v(
      dt(W(r), W(g)),
      k(([c, C]) => c <= C),
      ot()
    ),
    l
  ), B(v(l, Vt(50)), f);
  const x = Ct(
    v(
      dt(o, W(s), W(e), W(t), W(d)),
      Et((c, [{ scrollHeight: C, scrollTop: S }, w, L, P, a]) => {
        const p = S + w - C > -a, b = {
          scrollHeight: C,
          scrollTop: S,
          viewportHeight: w
        };
        if (p) {
          let z, F;
          return S > c.state.scrollTop ? (z = "SCROLLED_DOWN", F = c.state.scrollTop - S) : (z = "SIZE_DECREASED", F = c.state.scrollTop - S || c.scrollTopDelta), {
            atBottom: !0,
            atBottomBecause: z,
            scrollTopDelta: F,
            state: b
          };
        }
        let O;
        return b.scrollHeight > c.state.scrollHeight ? O = "SIZE_INCREASED" : w < c.state.viewportHeight ? O = "VIEWPORT_HEIGHT_DECREASING" : S < c.state.scrollTop ? O = "SCROLLING_UPWARDS" : O = "NOT_FULLY_SCROLLED_TO_LAST_ITEM_BOTTOM", {
          atBottom: !1,
          notAtBottomBecause: O,
          state: b
        };
      }, Zo),
      ot((c, C) => c !== void 0 && c.atBottom === C.atBottom)
    )
  ), R = pt(
    v(
      o,
      Et(
        (c, { scrollHeight: C, scrollTop: S, viewportHeight: w }) => {
          if (!no(c.scrollHeight, C)) {
            const L = C - (S + w) < 1;
            return c.scrollTop !== S && L ? {
              changed: !0,
              jump: c.scrollTop - S,
              scrollHeight: C,
              scrollTop: S
            } : {
              changed: !0,
              jump: 0,
              scrollHeight: C,
              scrollTop: S
            };
          }
          return {
            changed: !1,
            jump: 0,
            scrollHeight: C,
            scrollTop: S
          };
        },
        { changed: !1, jump: 0, scrollHeight: 0, scrollTop: 0 }
      ),
      V((c) => c.changed),
      k((c) => c.jump)
    ),
    0
  );
  B(
    v(
      x,
      k((c) => c.atBottom)
    ),
    i
  ), B(v(i, Vt(50)), u);
  const I = y(re);
  B(
    v(
      o,
      k(({ scrollTop: c }) => c),
      ot(),
      Et(
        (c, C) => et(m) ? { direction: c.direction, prevScrollTop: C } : { direction: C < c.prevScrollTop ? de : re, prevScrollTop: C },
        { direction: re, prevScrollTop: 0 }
      ),
      k((c) => c.direction)
    ),
    I
  ), B(v(o, Vt(50), vt(Yo)), I);
  const T = y(0);
  return B(
    v(
      h,
      V((c) => !c),
      vt(0)
    ),
    T
  ), B(
    v(
      r,
      Vt(100),
      D(h),
      V(([c, C]) => C),
      Et(([c, C], [S]) => [C, S], [0, 0]),
      k(([c, C]) => C - c)
    ),
    T
  ), {
    atBottomState: x,
    atBottomStateChange: u,
    atBottomThreshold: d,
    atTopStateChange: f,
    atTopThreshold: g,
    isAtBottom: i,
    isAtTop: l,
    isScrolling: h,
    lastJumpDueToItemResize: R,
    scrollDirection: I,
    scrollVelocity: T
  };
}, st(It)), fe = "top", me = "bottom", bn = "none";
function Rn(t, e, n) {
  return typeof t == "number" ? n === de && e === fe || n === re && e === me ? t : 0 : n === de ? e === fe ? t.main : t.reverse : e === me ? t.main : t.reverse;
}
function Hn(t, e) {
  return typeof t == "number" ? t : t[e] ?? 0;
}
const tn = q(
  ([{ deviation: t, fixedHeaderHeight: e, headerHeight: n, scrollTop: o, viewportHeight: r }]) => {
    const s = K(), i = y(0), l = y(0), u = y(0), f = pt(
      v(
        dt(
          W(o),
          W(r),
          W(n),
          W(s, Jt),
          W(u),
          W(i),
          W(e),
          W(t),
          W(l)
        ),
        k(
          ([
            d,
            g,
            h,
            [m, x],
            R,
            I,
            T,
            c,
            C
          ]) => {
            const S = d - c, w = I + T, L = Math.max(h - S, 0);
            let P = bn;
            const a = Hn(C, fe), p = Hn(C, me);
            return m -= c, m += h + T, x += h + T, x -= c, m > d + w - a && (P = de), x < d - L + g + p && (P = re), P !== bn ? [
              Math.max(S - h - Rn(R, fe, P) - a, 0),
              S - L - T + g + Rn(R, me, P) + p
            ] : null;
          }
        ),
        V((d) => d !== null),
        ot(Jt)
      ),
      [0, 0]
    );
    return {
      increaseViewportBy: l,
      // input
      listBoundary: s,
      overscan: u,
      topListHeight: i,
      // output
      visibleRange: f
    };
  },
  st(It),
  { singleton: !0 }
);
function Jo(t, e, n, o) {
  if (Oe(e)) {
    const r = o - e.groupIndices.length;
    if (r <= 0)
      return [{ index: e.groupIndices[0], offset: 0, size: 0 }];
    const s = Jn(Math.min(t, r - 1), e);
    return [
      { index: Ot(e.groupOffsetTree, s)[0], offset: 0, size: 0 },
      { data: n?.[0], index: s, offset: 0, size: 0 }
    ];
  }
  return [{ data: n?.[0], index: t, offset: 0, size: 0 }];
}
const Me = {
  bottom: 0,
  firstItemIndex: 0,
  items: [],
  offsetBottom: 0,
  offsetTop: 0,
  top: 0,
  topItems: [],
  topListHeight: 0,
  totalCount: 0
};
function ye(t, e, n, o, r, s) {
  const { lastIndex: i, lastOffset: l, lastSize: u } = r;
  let f = 0, d = 0;
  if (t.length > 0) {
    f = t[0].offset;
    const R = t[t.length - 1];
    d = R.offset + R.size;
  }
  const g = n - i, h = l + g * u + (g - 1) * o, m = f, x = h - d;
  return {
    bottom: d,
    firstItemIndex: s,
    items: En(t, r, s),
    offsetBottom: x,
    offsetTop: f,
    top: m,
    topItems: En(e, r, s),
    topListHeight: e.reduce((R, I) => I.size + R, 0),
    totalCount: n
  };
}
function oo(t, e, n, o, r, s) {
  let i = 0;
  if (n.groupIndices.length > 0)
    for (const m of n.groupIndices) {
      if (m - i >= t)
        break;
      i++;
    }
  const l = t + i, u = s !== void 0, f = s?.length ?? 0, d = Qe(e, u ? f : l), g = u ? Math.max(0, Math.min(l, f - d)) : l, h = Array.from({ length: g }).map((m, x) => ({
    data: s?.[x + d],
    index: x + d,
    offset: 0,
    size: 0
  }));
  return ye(h, [], g, r, n, o);
}
function En(t, e, n) {
  if (t.length === 0)
    return [];
  if (!Oe(e))
    return t.map((f) => ({ ...f, index: f.index + n, originalIndex: f.index }));
  const o = t[0].index, r = t[t.length - 1].index, s = [], i = Xt(e.groupOffsetTree, o, r);
  let l, u = 0;
  for (const f of t) {
    (!l || l.end < f.index) && (l = i.shift(), u = e.groupIndices.indexOf(l.start));
    let d;
    f.index === l.start ? d = {
      index: u,
      type: "group"
    } : d = {
      groupIndex: u,
      index: f.index - (u + 1) + n
    }, s.push({
      ...d,
      data: f.data,
      offset: f.offset,
      originalIndex: f.index,
      size: f.size
    });
  }
  return s;
}
function kn(t, e) {
  return t === void 0 ? 0 : typeof t == "number" ? t : t[e] ?? 0;
}
const Yt = q(
  ([
    { data: t, firstItemIndex: e, gap: n, sizes: o, totalCount: r },
    s,
    { listBoundary: i, topListHeight: l, visibleRange: u },
    { initialTopMostItemIndex: f, scrolledToInitialItem: d },
    { topListHeight: g },
    h,
    { didMount: m },
    { recalcInProgress: x }
  ]) => {
    const R = y([]), I = y(0), T = pt(
      v(
        o,
        V(({ sizeTree: a }) => !J(a)),
        vt(!0)
      ),
      !1
    ), c = K(), C = y(0);
    B(s.topItemsIndexes, R);
    const S = pt(
      v(
        dt(
          m,
          x,
          W(u, Jt),
          W(r),
          W(o),
          W(f),
          d,
          W(R),
          W(e),
          W(n),
          W(C),
          t,
          W(I)
        ),
        V(([a, p, , b, , , , , , , , O]) => {
          const z = O !== void 0 && O.length !== b;
          return a && !p && !z;
        }),
        k(
          ([
            ,
            ,
            [a, p],
            b,
            O,
            z,
            F,
            N,
            X,
            M,
            ft,
            Y,
            it
          ]) => {
            const ct = O, { offsetTree: mt, sizeTree: zt } = ct;
            if (b === 0)
              return { ...Me, totalCount: b };
            if (a === 0 && p === 0)
              return it === 0 ? { ...Me, totalCount: b } : oo(it, z, O, X, M, Y);
            if (J(zt))
              return it > 0 && !et(T) ? null : ye(
                Jo(Qe(z, b), ct, Y, b),
                [],
                b,
                M,
                ct,
                X
              );
            const Rt = [];
            if (N.length > 0) {
              const $ = N[0], j = N[N.length - 1];
              let lt = 0;
              for (const tt of Xt(zt, $, j)) {
                const Q = tt.value, ut = Math.max(tt.start, $), St = Math.min(tt.end, j);
                for (let at = ut; at <= St; at++)
                  Rt.push({ data: Y?.[at], index: at, offset: lt, size: Q }), lt += Q;
              }
            }
            if (!F)
              return ye([], Rt, b, M, ct, X);
            const wt = N.length > 0 ? N[N.length - 1] + 1 : 0, Se = Ao(mt, a, p, wt);
            if (Se.length === 0)
              return null;
            const ee = b - 1, Bt = ke([], ($) => {
              for (const j of Se) {
                const lt = j.value;
                let tt = lt.offset, Q = j.start;
                const ut = lt.size;
                if (lt.offset < a) {
                  Q += Math.floor((a - lt.offset + M) / (ut + M));
                  const at = Q - j.start;
                  tt += at * ut + at * M;
                }
                Q < wt && (tt += (wt - Q) * ut, Q = wt);
                const St = Math.min(j.end, ee);
                for (let at = Q; at <= St && !(tt >= p); at++)
                  $.push({ data: Y?.[at], index: at, offset: tt, size: ut }), tt += ut + M;
              }
            }), ne = kn(ft, fe), H = kn(ft, me);
            if (Bt.length > 0 && (ne > 0 || H > 0)) {
              const $ = Bt[0], j = Bt[Bt.length - 1];
              if (ne > 0 && $.index > wt) {
                const lt = Math.min(ne, $.index - wt), tt = [];
                let Q = $.offset;
                for (let ut = $.index - 1; ut >= $.index - lt; ut--) {
                  const at = Xt(zt, ut, ut)[0]?.value ?? $.size;
                  Q -= at + M, tt.unshift({ data: Y?.[ut], index: ut, offset: Q, size: at });
                }
                Bt.unshift(...tt);
              }
              if (H > 0 && j.index < ee) {
                const lt = Math.min(H, ee - j.index);
                let tt = j.offset + j.size + M;
                for (let Q = j.index + 1; Q <= j.index + lt; Q++) {
                  const St = Xt(zt, Q, Q)[0]?.value ?? j.size;
                  Bt.push({ data: Y?.[Q], index: Q, offset: tt, size: St }), tt += St + M;
                }
              }
            }
            return ye(Bt, Rt, b, M, ct, X);
          }
        ),
        //@ts-expect-error filter needs to be fixed
        V((a) => a !== null),
        ot()
      ),
      Me
    );
    B(
      v(
        t,
        V(Ke),
        k((a) => a?.length)
      ),
      r
    ), B(
      v(
        S,
        k((a) => a.topListHeight)
      ),
      g
    ), B(g, l), B(
      v(
        S,
        k((a) => [a.top, a.bottom])
      ),
      i
    ), B(
      v(
        S,
        k((a) => a.items)
      ),
      c
    );
    const w = Ct(
      v(
        S,
        V(({ items: a }) => a.length > 0),
        D(r, t),
        V(([{ items: a }, p]) => a[a.length - 1].originalIndex === p - 1),
        k(([{ items: a }, p, b]) => {
          const O = a[a.length - 1], z = O.type === "group" ? O.index + 1 : (O.groupIndex ?? -1) + 1;
          return [p - 1 - z, b];
        }),
        ot(Jt),
        // when every group is empty, only headers render and there is no item index to report.
        // Filter after the distinct check, so that the same index fires again once an item returns.
        V(([a]) => a >= 0),
        k(([a]) => a)
      )
    ), L = Ct(
      v(
        S,
        Vt(200),
        V(({ items: a, topItems: p }) => a.length > 0 && a[0].originalIndex === p.length),
        k(({ items: a }) => a[0].index),
        ot()
      )
    ), P = Ct(
      v(
        S,
        V(({ items: a }) => a.length > 0),
        // oxlint-disable-next-line array-callback-return -- callback always returns after trimming group sentinels
        k(({ items: a }) => {
          let p = 0, b = a.length - 1;
          for (; a[p].type === "group" && p < b; )
            p++;
          for (; a[b].type === "group" && b > p; )
            b--;
          return {
            endIndex: a[b].index,
            startIndex: a[p].index
          };
        }),
        ot(Zn)
      )
    );
    return {
      endReached: w,
      initialItemCount: I,
      itemsRendered: c,
      listState: S,
      minOverscanItemCount: C,
      rangeChanged: P,
      startReached: L,
      topItemsIndexes: R,
      ...h
    };
  },
  st(
    Mt,
    to,
    tn,
    pe,
    he,
    ge,
    At,
    Ze
  ),
  { singleton: !0 }
), ro = q(
  ([{ fixedFooterHeight: t, fixedHeaderHeight: e, footerHeight: n, headerHeight: o }, { listState: r }]) => {
    const s = K(), i = pt(
      v(
        dt(n, t, o, e, r),
        k(([l, u, f, d, g]) => l + u + f + d + g.offsetBottom + g.bottom)
      ),
      0
    );
    return B(W(i), s), { totalListHeight: i, totalListHeightChanged: s };
  },
  st(It, Yt),
  { singleton: !0 }
), Qo = q(
  ([{ viewportHeight: t }, { totalListHeight: e }]) => {
    const n = y(!1), o = pt(
      v(
        dt(n, t, e),
        V(([r]) => r),
        k(([, r, s]) => Math.max(0, r - s)),
        Vt(0),
        ot()
      ),
      0
    );
    return { alignToBottom: n, paddingTopAddition: o };
  },
  st(It, ro),
  { singleton: !0 }
), so = q(() => ({
  context: y(null)
})), tr = ({
  itemBottom: t,
  itemTop: e,
  locationParams: { align: n, behavior: o, ...r },
  viewportBottom: s,
  viewportTop: i
}) => e < i ? { ...r, align: n ?? "start", ...o === void 0 ? {} : { behavior: o } } : t > s ? { ...r, align: n ?? "end", ...o === void 0 ? {} : { behavior: o } } : null, io = q(
  ([
    { gap: t, sizes: e, totalCount: n },
    { fixedFooterHeight: o, fixedHeaderHeight: r, headerHeight: s, scrollingInProgress: i, scrollTop: l, viewportHeight: u },
    { scrollToIndex: f }
  ]) => {
    const d = K();
    return B(
      v(
        d,
        D(e, u, n, s, r, o, l),
        D(t),
        k(([[g, h, m, x, R, I, T, c], C]) => {
          const { calculateViewLocation: S = tr, done: w, ...L } = g, P = Qn(g, h, x - 1), a = ae(P, h.offsetTree, C) + R + I, p = a + Ot(h.sizeTree, P)[1], b = c + I, O = c + m - T, z = S({
            itemBottom: p,
            itemTop: a,
            locationParams: L,
            viewportBottom: O,
            viewportTop: b
          });
          return z === null ? w?.() : w && kt(
            v(
              i,
              V((F) => !F),
              // skips the initial publish of false, and the cleanup call.
              // but if scrollingInProgress is true, we skip the initial publish.
              qt(et(i) ? 1 : 2)
            ),
            w
          ), z;
        }),
        V((g) => g !== null)
      ),
      f
    ), {
      scrollIntoView: d
    };
  },
  st(Mt, It, he, Yt, Gt),
  { singleton: !0 }
);
function Ln(t) {
  return t === !1 ? !1 : t === "smooth" ? "smooth" : "auto";
}
const er = (t, e) => typeof t == "function" ? Ln(t(e)) : e && Ln(t), nr = q(
  ([
    { listRefresh: t, totalCount: e, fixedItemSize: n, data: o },
    { atBottomState: r, isAtBottom: s },
    { scrollToIndex: i },
    { scrolledToInitialItem: l },
    { didMount: u, propsReady: f },
    { log: d },
    { scrollingInProgress: g },
    { context: h },
    { scrollIntoView: m }
  ]) => {
    const x = y(!1), R = K();
    let I = null;
    function T(w) {
      _(i, {
        align: "end",
        behavior: w,
        index: "LAST"
      });
    }
    Z(
      v(
        dt(v(W(e), qt(1)), u),
        D(W(x), s, l, g),
        k(([[w, L], P, a, p, b]) => {
          let O = L && p, z = "auto";
          return O && (z = er(P, a || b), O = O && z !== !1), { followOutputBehavior: z, shouldFollow: O, totalCount: w };
        }),
        V(({ shouldFollow: w }) => w)
      ),
      ({ followOutputBehavior: w, totalCount: L }) => {
        I !== null && (I(), I = null), et(n) === void 0 ? I = kt(t, () => {
          et(d)("following output to ", { totalCount: L }, gt.DEBUG), T(w), I = null;
        }) : requestAnimationFrame(() => {
          et(d)("following output to ", { totalCount: L }, gt.DEBUG), T(w);
        });
      }
    );
    function c(w) {
      const L = kt(r, (P) => {
        w && !P.atBottom && P.notAtBottomBecause === "SIZE_INCREASED" && I === null && (et(d)("scrolling to bottom due to increased size", {}, gt.DEBUG), T("auto"));
      });
      setTimeout(L, 100);
    }
    Z(
      v(
        dt(W(x), e, f),
        V(([w, , L]) => w !== !1 && L),
        Et(
          ({ value: w }, [, L]) => ({ refreshed: w === L, value: L }),
          { refreshed: !1, value: 0 }
        ),
        V(({ refreshed: w }) => w),
        D(x, e)
      ),
      ([, w]) => {
        et(l) && c(w !== !1);
      }
    ), Z(R, () => {
      c(et(x) !== !1);
    }), Z(dt(W(x), r), ([w, L]) => {
      w !== !1 && !L.atBottom && L.notAtBottomBecause === "VIEWPORT_HEIGHT_DECREASING" && T("auto");
    });
    const C = y(null), S = K();
    return B(
      be(
        v(
          W(o),
          k((w) => w?.length ?? 0)
        ),
        v(W(e))
      ),
      S
    ), Z(
      v(
        dt(v(S, qt(1)), u),
        D(W(C), l, g, h),
        k(([[w, L], P, a, p, b]) => L && a && P?.({ context: b, totalCount: w, scrollingInProgress: p })),
        V((w) => !!w),
        Vt(0)
      ),
      (w) => {
        I !== null && (I(), I = null), et(n) === void 0 ? I = kt(t, () => {
          et(d)("scrolling into view", {}), _(m, w), I = null;
        }) : requestAnimationFrame(() => {
          et(d)("scrolling into view", {}), _(m, w);
        });
      }
    ), { autoscrollToBottom: R, followOutput: x, scrollIntoViewOnChange: C };
  },
  st(
    Mt,
    ge,
    he,
    pe,
    At,
    Gt,
    It,
    so,
    io
  )
), or = q(
  ([{ data: t, firstItemIndex: e, gap: n, sizes: o }, { initialTopMostItemIndex: r }, { initialItemCount: s, listState: i }, { didMount: l }]) => (B(
    v(
      l,
      D(s),
      V(([, u]) => u !== 0),
      D(r, o, e, n, t),
      k(([[, u], f, d, g, h, m]) => oo(u, f, d, g, h, m))
    ),
    i
  ), {}),
  st(Mt, pe, Yt, At),
  { singleton: !0 }
), rr = q(
  ([{ didMount: t }, { scrollTo: e }, { listState: n }]) => {
    const o = y(0);
    return Z(
      v(
        t,
        D(o),
        V(([, r]) => r !== 0),
        k(([, r]) => ({ top: r }))
      ),
      (r) => {
        kt(
          v(
            n,
            qt(1),
            V((s) => s.items.length > 1)
          ),
          () => {
            requestAnimationFrame(() => {
              _(e, r);
            });
          }
        );
      }
    ), {
      initialScrollTop: o
    };
  },
  st(At, It, Yt),
  { singleton: !0 }
), lo = q(
  ([{ scrollVelocity: t }]) => {
    const e = y(!1), n = K(), o = y(!1);
    return B(
      v(
        t,
        D(o, e, n),
        V(([r, s]) => s !== !1 && s !== void 0),
        k(([r, s, i, l]) => {
          const { enter: u, exit: f } = s;
          if (i) {
            if (f(r, l))
              return !1;
          } else if (u(r, l))
            return !0;
          return i;
        }),
        ot()
      ),
      e
    ), Z(
      v(dt(e, t, n), D(o)),
      ([[r, s, i], l]) => {
        r && l !== !1 && l !== void 0 && l.change && l.change(s, i);
      }
    ), { isSeeking: e, scrollSeekConfiguration: o, scrollSeekRangeChanged: n, scrollVelocity: t };
  },
  st(ge),
  { singleton: !0 }
), en = q(([{ scrollBy: t, scrollContainerState: e, scrollTo: n }]) => {
  const o = K(), r = K(), s = K(), i = K(), l = y(!1), u = y(void 0), f = pt(
    v(
      r,
      k(({ zoomRatio: d }) => d ?? 1)
    ),
    1
  );
  return B(
    v(
      dt(o, r),
      k(([{ scrollTop: d, viewportHeight: g }, { listHeight: h, offsetTop: m, zoomRatio: x = 1 }]) => ({
        scrollHeight: h,
        scrollTop: Math.max(0, Ht(d - m, x)),
        viewportHeight: Ht(g, x)
      }))
    ),
    e
  ), B(
    v(
      n,
      D(r),
      k(([d, { offsetTop: g, zoomRatio: h = 1 }]) => ({
        ...d,
        top: Ht(d.top, 1 / h) + g
      }))
    ),
    s
  ), B(
    v(
      t,
      D(f),
      k(
        ([d, g]) => d.top === void 0 ? d : { ...d, top: Ht(d.top, 1 / g) }
      )
    ),
    i
  ), {
    customScrollParent: u,
    // config
    useWindowScroll: l,
    // input
    windowScrollContainerState: o,
    // signals
    windowScrollBy: i,
    windowScrollTo: s,
    windowViewportRect: r
  };
}, st(It)), sr = q(
  ([
    { sizeRanges: t, sizes: e },
    { headerHeight: n, scrollTop: o },
    { initialTopMostItemIndex: r },
    { didMount: s },
    { useWindowScroll: i, windowScrollContainerState: l, windowViewportRect: u }
  ]) => {
    const f = K(), d = y(void 0), g = y(null), h = y(null);
    return B(l, g), B(u, h), Z(
      v(
        f,
        D(e, o, i, g, h, n)
      ),
      ([m, x, R, I, T, c, C]) => {
        const S = No(x.sizeTree);
        I && T !== null && c !== null && (R = Ht(T.scrollTop - c.offsetTop, c.zoomRatio ?? 1)), R -= C, m({ ranges: S, scrollTop: R });
      }
    ), B(v(d, V(Ke), k(ir)), r), B(
      v(
        s,
        D(d),
        V(([, m]) => m !== void 0),
        ot(),
        k(([, m]) => m.ranges)
      ),
      t
    ), {
      getState: f,
      restoreStateFrom: d
    };
  },
  st(Mt, It, pe, At, en)
);
function ir(t) {
  return { align: "start", index: 0, offset: t.scrollTop };
}
const lr = q(([{ topItemsIndexes: t }]) => {
  const e = y(0);
  return B(
    v(
      e,
      V((n) => n >= 0),
      k((n) => Array.from({ length: n }).map((o, r) => r))
    ),
    t
  ), { topItemCount: e };
}, st(Yt));
function co(t) {
  let e = !1, n;
  return (() => (e || (e = !0, n = t()), n));
}
const cr = co(() => /iP(ad|od|hone)/i.test(navigator.userAgent) && /WebKit/i.test(navigator.userAgent)), ur = q(
  ([
    { deviation: t, deviationCommitted: e, scrollBy: n, scrollingInProgress: o, scrollTop: r },
    { isAtBottom: s, isScrolling: i, lastJumpDueToItemResize: l, scrollDirection: u },
    { listState: f },
    { beforeUnshiftWith: d, gap: g, shiftWithOffset: h, sizes: m },
    { log: x },
    { recalcInProgress: R }
  ]) => {
    const I = Ct(
      v(
        f,
        D(l),
        Et(
          ([, S, w, L], [{ bottom: P, items: a, offsetBottom: p, totalCount: b }, O]) => {
            const z = P + p;
            let F = 0;
            return w === b && S.length > 0 && a.length > 0 && (a[0].originalIndex === 0 && S[0].originalIndex === 0 || (F = z - L, F !== 0 && (F += O))), [F, a, b, z];
          },
          [0, [], 0, 0]
        ),
        V(([S]) => S !== 0),
        D(r, u, o, s, x, R),
        V(([, S, w, L, , , P]) => !P && !L && S !== 0 && w === de),
        k(([[S], , , , , w]) => (w("Upward scrolling compensation", { amount: S }, gt.DEBUG), S))
      )
    );
    function T(S) {
      S > 0 ? (_(n, { behavior: "auto", top: -S }), _(t, 0)) : (_(t, 0), _(n, { behavior: "auto", top: -S }));
    }
    Z(v(I, D(t, i)), ([S, w, L]) => {
      L && cr() ? _(t, w - S) : T(-S);
    }), Z(
      v(
        dt(pt(i, !1), t, R),
        V(([S, w, L]) => !S && !L && w !== 0),
        k(([S, w]) => w),
        Vt(1)
      ),
      T
    ), B(
      v(
        h,
        k((S) => ({ top: -S }))
      ),
      n
    );
    let c = null;
    function C() {
      if (c === null)
        return;
      const { offset: S } = c;
      c = null, _(n, { top: S }), requestAnimationFrame(() => {
        _(t, 0), _(R, !1);
      });
    }
    return Z(e, (S) => {
      c === null || !c.acknowledgeable || S === c.offset && C();
    }), Z(
      v(
        d,
        D(m, g),
        k(([S, { groupIndices: w, lastSize: L, sizeTree: P }, a]) => {
          function p(N) {
            return N * (L + a);
          }
          if (w.length === 0)
            return p(S);
          let b = 0;
          const O = ue(P, 0);
          let z = 0, F = 0;
          for (; z < S; ) {
            z++, b += O;
            let N = w.length === F + 1 ? 1 / 0 : w[F + 1] - w[F] - 1;
            z + N > S && (b -= O, N = S - z + 1), z += N, b += p(N), F++;
          }
          return b;
        })
      ),
      (S) => {
        c = { acknowledgeable: et(t) !== S, offset: S }, _(t, S), requestAnimationFrame(C);
      }
    ), { deviation: t };
  },
  st(It, ge, Yt, Mt, Gt, Ze)
), ar = q(
  ([
    t,
    e,
    n,
    o,
    r,
    s,
    i,
    l,
    u,
    f,
    d
  ]) => ({
    ...t,
    ...e,
    ...n,
    ...o,
    ...r,
    ...s,
    ...i,
    ...l,
    ...u,
    ...f,
    ...d
  }),
  st(
    tn,
    or,
    At,
    lo,
    ro,
    rr,
    Qo,
    en,
    io,
    Gt,
    so
  )
), uo = q(
  ([
    {
      data: t,
      defaultItemSize: e,
      firstItemIndex: n,
      fixedItemSize: o,
      fixedGroupSize: r,
      gap: s,
      groupIndices: i,
      heightEstimates: l,
      itemSize: u,
      sizeRanges: f,
      sizes: d,
      statefulTotalCount: g,
      totalCount: h,
      trackItemSizes: m
    },
    { initialItemFinalLocationReached: x, initialTopMostItemIndex: R, scrolledToInitialItem: I },
    T,
    c,
    C,
    S,
    { scrollToIndex: w },
    L,
    { topItemCount: P },
    { groupCounts: a },
    p
  ]) => {
    const { listState: b, minOverscanItemCount: O, topItemsIndexes: z, rangeChanged: F, ...N } = S;
    return B(F, p.scrollSeekRangeChanged), B(
      v(
        dt(p.windowViewportRect, T.headerHeight, T.fixedHeaderHeight),
        // Keep a measurement range active when a window-scrolling list starts below the viewport.
        // One content pixel beyond the headers is enough to render the probe item and estimate the full list height.
        k(([X, M, ft]) => Math.max(M + ft + 1, X.visibleHeight))
      ),
      T.viewportHeight
    ), {
      data: t,
      defaultItemHeight: e,
      firstItemIndex: n,
      fixedItemHeight: o,
      fixedGroupHeight: r,
      gap: s,
      groupCounts: a,
      heightEstimates: l,
      initialItemFinalLocationReached: x,
      initialTopMostItemIndex: R,
      scrolledToInitialItem: I,
      sizeRanges: f,
      topItemCount: P,
      topItemsIndexes: z,
      // input
      totalCount: h,
      ...C,
      groupIndices: i,
      itemSize: u,
      listState: b,
      minOverscanItemCount: O,
      scrollToIndex: w,
      // output
      statefulTotalCount: g,
      trackItemSizes: m,
      // exported from stateFlagsSystem
      rangeChanged: F,
      ...N,
      // the bag of IO from featureGroup1System
      ...p,
      ...T,
      sizes: d,
      ...c
    };
  },
  st(
    Mt,
    pe,
    It,
    sr,
    nr,
    Yt,
    he,
    ur,
    lr,
    to,
    ar
  )
);
function dr(t, e) {
  const n = {}, o = {};
  let r = 0;
  const s = t.length;
  for (; r < s; )
    o[t[r]] = 1, r += 1;
  for (const i in e)
    Object.hasOwn(o, i) || (n[i] = e[i]);
  return n;
}
const Te = typeof document > "u" ? E.useEffect : E.useLayoutEffect;
function nn(t, e, n) {
  const o = Object.keys(e.required || {}), r = Object.keys(e.optional || {}), s = Object.keys(e.methods || {}), i = Object.keys(e.events || {}), l = E.createContext({});
  function u(T, c) {
    T.propsReady !== void 0 && _(T.propsReady, !1);
    for (const C of o) {
      const S = T[e.required[C]];
      _(S, c[C]);
    }
    for (const C of r)
      if (C in c) {
        const S = T[e.optional[C]];
        _(S, c[C]);
      }
    T.propsReady !== void 0 && _(T.propsReady, !0);
  }
  function f(T) {
    return s.reduce((c, C) => (c[C] = (S) => {
      const w = T[e.methods[C]];
      _(w, S);
    }, c), {});
  }
  function d(T) {
    return i.reduce((c, C) => (c[C] = Ho(T[e.events[C]]), c), {});
  }
  const g = E.forwardRef(function(c, C) {
    const { children: S, ...w } = c, [L] = E.useState(() => ke(Lo(t), (p) => {
      u(p, w);
    })), [P] = E.useState(Sn(d, L));
    Te(() => {
      for (const p of i)
        p in w && Z(P[p], w[p]);
      return () => {
        Object.values(P).map(je);
      };
    }, [w, P, L]), Te(() => {
      u(L, w);
    }), E.useImperativeHandle(C, In(f(L)));
    const a = n;
    return /* @__PURE__ */ G(l.Provider, { value: L, children: n === void 0 ? S : /* @__PURE__ */ G(a, { ...dr([...o, ...r, ...i], w), children: S }) });
  }), h = (T) => {
    const c = E.useContext(l);
    return E.useCallback(
      (C) => {
        _(c[T], C);
      },
      [c, T]
    );
  }, m = (T) => {
    const C = E.useContext(l)[T], S = E.useCallback(
      (w) => Z(C, w),
      [C]
    );
    return E.useSyncExternalStore(
      S,
      () => et(C),
      () => et(C)
    );
  }, x = (T) => {
    const C = E.useContext(l)[T], [S, w] = E.useState(Sn(et, C));
    return Te(
      () => Z(C, (L) => {
        L !== S && w(In(L));
      }),
      [C, S]
    ), S;
  }, R = parseInt(E.version, 10) >= 18 ? m : x;
  return {
    Component: g,
    useEmitter: (T, c) => {
      const S = E.useContext(l)[T];
      Te(() => Z(S, c), [c, S]);
    },
    useEmitterValue: R,
    usePublisher: h
  };
}
const Ie = E.createContext(void 0), ao = E.createContext(void 0), Ve = "-webkit-sticky", On = "sticky", on = co(() => {
  if (typeof document > "u")
    return On;
  const t = document.createElement("div");
  return t.style.position = Ve, t.style.position === Ve ? Ve : On;
});
function We(t) {
  return "self" in t;
}
function fr(t) {
  return "body" in t;
}
function fo(t, e, n, o = te, r, s) {
  const i = E.useRef(null), l = E.useRef(null), u = E.useRef(null), f = E.useCallback(
    (h) => {
      let m, x, R;
      const I = h.target;
      if (fr(I) || We(I)) {
        const c = We(I) ? I : I.defaultView;
        R = s === !0 ? Dt(c, c.scrollX) : c.scrollY, m = s === !0 ? c.document.documentElement.scrollWidth : c.document.documentElement.scrollHeight, x = s === !0 ? c.innerWidth : c.innerHeight;
      } else
        R = s === !0 ? Dt(I, I.scrollLeft) : I.scrollTop, m = s === !0 ? I.scrollWidth : I.scrollHeight, x = s === !0 ? I.offsetWidth : I.offsetHeight;
      const T = () => {
        t({
          scrollHeight: m,
          scrollTop: Math.max(R, 0),
          viewportHeight: x
        });
      };
      h.suppressFlushSync === !0 ? T() : To.flushSync(T), l.current !== null && (Math.abs(R - l.current) < 1 || R <= 0 || R === m - x) && (l.current = null, e(!0), u.current && (clearTimeout(u.current), u.current = null));
    },
    [t, e, s]
  );
  E.useEffect(() => {
    const h = r ?? i.current;
    return o(r ?? i.current), f({ suppressFlushSync: !0, target: h }), h.addEventListener("scroll", f, { passive: !0 }), () => {
      o(null), h.removeEventListener("scroll", f);
    };
  }, [i, f, n, o, r]);
  function d(h) {
    const m = i.current;
    if (!m || (s === !0 ? "offsetWidth" in m && m.offsetWidth === 0 : "offsetHeight" in m && m.offsetHeight === 0))
      return;
    const x = h.behavior === "smooth";
    let R, I, T;
    We(m) ? (I = Math.max(
      Lt(m.document.documentElement, s === !0 ? "width" : "height"),
      s === !0 ? m.document.documentElement.scrollWidth : m.document.documentElement.scrollHeight
    ), R = s === !0 ? m.innerWidth : m.innerHeight, T = s === !0 ? Dt(m, m.scrollX) : m.scrollY) : (I = m[s === !0 ? "scrollWidth" : "scrollHeight"], R = Lt(m, s === !0 ? "width" : "height", m), T = s === !0 ? Dt(m, m.scrollLeft) : m.scrollTop);
    const c = I - R;
    if (h.top === void 0) {
      m.scrollTo(h);
      return;
    }
    const C = Math.ceil(Math.max(Math.min(c, h.top), 0));
    if (h.top = C, no(R, I) || C === T) {
      t({ scrollHeight: I, scrollTop: T, viewportHeight: R }), x && e(!0);
      return;
    }
    x ? (l.current = C, u.current && clearTimeout(u.current), u.current = setTimeout(() => {
      u.current = null, l.current = null, e(!0);
    }, 1e3)) : l.current = null, s === !0 && (h = {
      ...h.behavior === void 0 ? {} : { behavior: h.behavior },
      left: vn(m, C)
    }), m.scrollTo(h);
  }
  return { scrollByCallback: E.useCallback(
    (h) => {
      s === !0 && (h = {
        ...h.behavior === void 0 ? {} : { behavior: h.behavior },
        ...h.top === void 0 ? {} : { left: vn(i.current, h.top) }
      }), i.current.scrollBy(h);
    },
    [s]
  ), scrollerRef: i, scrollToCallback: d };
}
function rn(t) {
  return t;
}
const mr = /* @__PURE__ */ q(() => {
  const t = y((l) => `Item ${l}`), e = y((l) => `Group ${l}`), n = y({}), o = y(rn), r = y("div"), s = y(te), i = (l, u = null) => pt(
    v(
      n,
      k((f) => f[l]),
      ot()
    ),
    u
  );
  return {
    components: n,
    computeItemKey: o,
    EmptyPlaceholder: i("EmptyPlaceholder"),
    FooterComponent: i("Footer"),
    GroupComponent: i("Group", "div"),
    groupContent: e,
    HeaderComponent: i("Header"),
    HeaderFooterTag: r,
    ItemComponent: i("Item", "div"),
    itemContent: t,
    ListComponent: i("List", "div"),
    ScrollerComponent: i("Scroller", "div"),
    scrollerRef: s,
    ScrollSeekPlaceholder: i("ScrollSeekPlaceholder"),
    TopItemListComponent: i("TopItemList")
  };
}), hr = /* @__PURE__ */ q(
  ([t, e]) => ({ ...t, ...e }),
  st(uo, mr)
), pr = ({ height: t }) => /* @__PURE__ */ G("div", { style: { height: t } }), gr = { overflowAnchor: "none", position: on(), zIndex: 1 }, mo = { overflowAnchor: "none" }, Ir = { ...mo, display: "inline-block", height: "100%" }, zn = /* @__PURE__ */ E.memo(function({ showTopList: e = !1 }) {
  const n = A("listState"), o = Tt("sizeRanges"), r = A("useWindowScroll"), s = A("customScrollParent"), i = Tt("windowScrollContainerState"), l = Tt("scrollContainerState"), u = s || r ? i : l, f = A("itemContent"), d = A("context"), g = A("groupContent"), h = A("trackItemSizes"), m = A("itemSize"), x = A("log"), R = Tt("gap"), I = A("horizontalDirection"), { callbackRef: T } = $n(
    o,
    m,
    h,
    e ? te : u,
    x,
    R,
    s,
    I,
    A("skipAnimationFrameInResizeObserver")
  ), [c, C] = E.useState(0);
  un("deviation", (M) => {
    c !== M && C(M);
  });
  const S = Tt("deviationCommitted");
  Le(() => {
    S(c);
  }, [c, S]);
  const w = A("EmptyPlaceholder"), L = A("ScrollSeekPlaceholder") ?? pr, P = A("ListComponent"), a = A("ItemComponent"), p = A("GroupComponent"), b = A("computeItemKey"), O = A("isSeeking"), z = A("groupIndices").length > 0, F = A("alignToBottom"), N = A("initialItemFinalLocationReached"), X = e ? {} : {
    boxSizing: "border-box",
    ...I ? {
      display: "inline-block",
      height: "100%",
      marginInlineStart: c === 0 ? F ? "auto" : 0 : c,
      paddingInlineEnd: n.offsetBottom,
      paddingInlineStart: n.offsetTop,
      whiteSpace: "nowrap"
    } : {
      marginTop: c === 0 ? F ? "auto" : 0 : c,
      paddingBottom: n.offsetBottom,
      paddingTop: n.offsetTop
    },
    ...N ? {} : { visibility: "hidden" }
  };
  return !e && n.totalCount === 0 && w !== null && w !== void 0 ? /* @__PURE__ */ G(w, { ...rt(w, d) }) : /* @__PURE__ */ G(
    P,
    {
      ...rt(P, d),
      "data-testid": e ? "virtuoso-top-item-list" : "virtuoso-item-list",
      ref: T,
      style: X,
      children: (e ? n.topItems : n.items).map((M) => {
        const ft = M.originalIndex, Y = b(ft + n.firstItemIndex, M.data, d);
        return O ? /* @__PURE__ */ Kt(
          L,
          {
            ...rt(L, d),
            height: M.size,
            index: M.index,
            key: Y,
            type: M.type || "item",
            ...M.type === "group" ? {} : { groupIndex: M.groupIndex }
          }
        ) : M.type === "group" ? /* @__PURE__ */ Kt(
          p,
          {
            ...rt(p, d),
            "data-index": ft,
            "data-item-index": M.index,
            "data-known-size": M.size,
            key: Y,
            style: gr
          },
          g(M.index, d)
        ) : /* @__PURE__ */ Kt(
          a,
          {
            ...rt(a, d),
            ...ho(a, M.data),
            "data-index": ft,
            "data-item-group-index": M.groupIndex,
            "data-item-index": M.index,
            "data-known-size": M.size,
            key: Y,
            style: I ? Ir : mo
          },
          z ? f(M.index, M.groupIndex, M.data, d) : f(M.index, M.data, d)
        );
      })
    }
  );
}), Sr = {
  height: "100%",
  outline: "none",
  overflowY: "auto",
  position: "relative",
  WebkitOverflowScrolling: "touch"
}, xr = {
  outline: "none",
  overflowX: "auto",
  position: "relative"
}, ze = (t) => ({
  height: "100%",
  position: "absolute",
  top: 0,
  width: "100%",
  ...t ? { display: "flex", flexDirection: "column" } : void 0
}), sn = (t, e, n = 0) => ({
  ...ze(t),
  position: e ? "relative" : "absolute",
  top: e ? -n : 0
}), vr = {
  position: on(),
  top: 0,
  width: "100%",
  zIndex: 1
};
function rt(t, e) {
  if (typeof t != "string")
    return { context: e };
}
function ho(t, e) {
  return { item: typeof t == "string" ? void 0 : e };
}
const Tr = /* @__PURE__ */ E.memo(function() {
  const e = A("HeaderComponent"), n = Tt("headerHeight"), o = A("HeaderFooterTag"), r = Ft(
    E.useMemo(
      () => (i) => {
        n(Lt(i, "height"));
      },
      [n]
    ),
    !0,
    A("skipAnimationFrameInResizeObserver")
  ), s = A("context");
  return e != null ? /* @__PURE__ */ G(o, { ref: r, children: /* @__PURE__ */ G(e, { ...rt(e, s) }) }) : null;
}), Cr = /* @__PURE__ */ E.memo(function() {
  const e = A("FooterComponent"), n = Tt("footerHeight"), o = A("HeaderFooterTag"), r = Ft(
    E.useMemo(
      () => (i) => {
        n(Lt(i, "height"));
      },
      [n]
    ),
    !0,
    A("skipAnimationFrameInResizeObserver")
  ), s = A("context");
  return e != null ? /* @__PURE__ */ G(o, { ref: r, children: /* @__PURE__ */ G(e, { ...rt(e, s) }) }) : null;
});
function ln({ useEmitter: t, useEmitterValue: e, usePublisher: n }) {
  return E.memo(function({ children: s, style: i, context: l, ...u }) {
    const f = n("scrollContainerState"), d = e("ScrollerComponent"), g = n("smoothScrollTargetReached"), h = e("scrollerRef"), m = e("horizontalDirection") || !1, { scrollByCallback: x, scrollerRef: R, scrollToCallback: I } = fo(
      f,
      g,
      d,
      h,
      void 0,
      m
    ), T = E.useContext(Ie), c = E.useRef(0), C = E.useCallback((L) => {
      c.current = L;
    }, []);
    t("totalListHeight", C);
    const S = E.useCallback(
      (L) => {
        if (!T || L.top === void 0)
          return;
        const P = Math.max(c.current, T.viewportHeight), a = Math.ceil(Math.max(Math.min(P - T.viewportHeight, L.top), 0));
        f({ scrollHeight: P, scrollTop: a, viewportHeight: T.viewportHeight }), L.behavior === "smooth" && g(!0);
      },
      [T, f, g]
    );
    return t("scrollTo", T ? S : I), t("scrollBy", x), /* @__PURE__ */ G(
      d,
      {
        "data-testid": "virtuoso-scroller",
        "data-virtuoso-scroller": !0,
        ref: R,
        style: { ...m ? xr : Sr, ...i },
        tabIndex: 0,
        ...u,
        ...rt(d, l),
        children: s
      }
    );
  });
}
function cn({ useEmitter: t, useEmitterValue: e, usePublisher: n }) {
  return E.memo(function({ children: s, style: i, context: l, ...u }) {
    const f = n("windowScrollContainerState"), d = e("ScrollerComponent"), g = n("smoothScrollTargetReached"), h = e("totalListHeight"), m = e("deviation"), x = e("customScrollParent"), R = E.useRef(null), I = e("scrollerRef"), { scrollByCallback: T, scrollerRef: c, scrollToCallback: C } = fo(
      f,
      g,
      d,
      I,
      x
    );
    return Le(() => (c.current = x ?? R.current?.ownerDocument.defaultView, () => {
      c.current = null;
    }), [c, x]), t("windowScrollTo", C), t("windowScrollBy", T), /* @__PURE__ */ G(
      d,
      {
        ref: R,
        "data-virtuoso-scroller": !0,
        style: { position: "relative", ...i, ...h === 0 ? void 0 : { height: h + m } },
        ...u,
        ...rt(d, l),
        children: s
      }
    );
  });
}
const wr = ({ children: t }) => {
  const e = E.useContext(Ie), n = Tt("viewportHeight"), o = Tt("fixedItemHeight"), r = A("alignToBottom"), s = A("horizontalDirection"), i = E.useMemo(
    () => ie(n, (u) => Lt(u, s ? "width" : "height")),
    [n, s]
  ), l = Ft(i, !0, A("skipAnimationFrameInResizeObserver"));
  return E.useEffect(() => {
    e && (n(e.viewportHeight), o(e.itemHeight));
  }, [e, n, o]), /* @__PURE__ */ G("div", { "data-viewport-type": "element", ref: l, style: ze(r), children: t });
}, yr = ({ children: t }) => {
  const e = E.useContext(Ie), n = Tt("windowViewportRect"), o = Tt("fixedItemHeight"), r = A("customScrollParent"), s = A("useWindowScroll"), i = A("topListHeight"), l = Ye(
    n,
    r,
    A("skipAnimationFrameInResizeObserver")
  ), u = A("alignToBottom");
  return E.useEffect(() => {
    e && (o(e.itemHeight), n({ listHeight: 0, offsetTop: 0, visibleHeight: e.viewportHeight, visibleWidth: 100 }));
  }, [e, n, o]), /* @__PURE__ */ G("div", { "data-viewport-type": "window", ref: l, style: sn(u, s, i), children: t });
}, br = ({ children: t }) => {
  const e = A("TopItemListComponent") ?? "div", n = A("headerHeight"), o = { ...vr, marginTop: `${n}px` }, r = A("context");
  return /* @__PURE__ */ G(e, { style: o, ...rt(e, r), children: t });
}, Rr = /* @__PURE__ */ E.memo(function(e) {
  const n = A("useWindowScroll"), o = A("topItemsIndexes").length > 0, r = A("customScrollParent"), s = A("context");
  return /* @__PURE__ */ jt(r || n ? Er : Hr, { ...e, context: s, children: [
    o && /* @__PURE__ */ G(br, { children: /* @__PURE__ */ G(zn, { showTopList: !0 }) }),
    /* @__PURE__ */ jt(r || n ? yr : wr, { children: [
      /* @__PURE__ */ G(Tr, {}),
      /* @__PURE__ */ G(zn, {}),
      /* @__PURE__ */ G(Cr, {})
    ] })
  ] });
}), {
  Component: po,
  useEmitter: un,
  useEmitterValue: A,
  usePublisher: Tt
} = /* @__PURE__ */ nn(
  hr,
  {
    optional: {
      restoreStateFrom: "restoreStateFrom",
      context: "context",
      followOutput: "followOutput",
      scrollIntoViewOnChange: "scrollIntoViewOnChange",
      itemContent: "itemContent",
      groupContent: "groupContent",
      overscan: "overscan",
      increaseViewportBy: "increaseViewportBy",
      minOverscanItemCount: "minOverscanItemCount",
      totalCount: "totalCount",
      groupCounts: "groupCounts",
      topItemCount: "topItemCount",
      firstItemIndex: "firstItemIndex",
      initialTopMostItemIndex: "initialTopMostItemIndex",
      components: "components",
      atBottomThreshold: "atBottomThreshold",
      atTopThreshold: "atTopThreshold",
      computeItemKey: "computeItemKey",
      defaultItemHeight: "defaultItemHeight",
      fixedGroupHeight: "fixedGroupHeight",
      // Must be set above 'fixedItemHeight'
      fixedItemHeight: "fixedItemHeight",
      heightEstimates: "heightEstimates",
      itemSize: "itemSize",
      scrollSeekConfiguration: "scrollSeekConfiguration",
      headerFooterTag: "HeaderFooterTag",
      data: "data",
      initialItemCount: "initialItemCount",
      initialScrollTop: "initialScrollTop",
      alignToBottom: "alignToBottom",
      useWindowScroll: "useWindowScroll",
      customScrollParent: "customScrollParent",
      scrollerRef: "scrollerRef",
      logLevel: "logLevel",
      horizontalDirection: "horizontalDirection",
      skipAnimationFrameInResizeObserver: "skipAnimationFrameInResizeObserver"
    },
    methods: {
      scrollToIndex: "scrollToIndex",
      scrollIntoView: "scrollIntoView",
      scrollTo: "scrollTo",
      scrollBy: "scrollBy",
      autoscrollToBottom: "autoscrollToBottom",
      getState: "getState"
    },
    events: {
      isScrolling: "isScrolling",
      endReached: "endReached",
      startReached: "startReached",
      rangeChanged: "rangeChanged",
      atBottomStateChange: "atBottomStateChange",
      atTopStateChange: "atTopStateChange",
      totalListHeightChanged: "totalListHeightChanged",
      itemsRendered: "itemsRendered",
      groupIndices: "groupIndices"
    }
  },
  Rr
), Hr = /* @__PURE__ */ ln({ useEmitter: un, useEmitterValue: A, usePublisher: Tt }), Er = /* @__PURE__ */ cn({ useEmitter: un, useEmitterValue: A, usePublisher: Tt }), ss = po, is = po, kr = /* @__PURE__ */ q(() => {
  const t = y((f) => /* @__PURE__ */ jt("td", { children: [
    "Item $",
    f
  ] })), e = y(null), n = y((f) => /* @__PURE__ */ jt("td", { colSpan: 1e3, children: [
    "Group ",
    f
  ] })), o = y(null), r = y(null), s = y({}), i = y(rn), l = y(te), u = (f, d = null) => pt(
    v(
      s,
      k((g) => g[f]),
      ot()
    ),
    d
  );
  return {
    components: s,
    computeItemKey: i,
    context: e,
    EmptyPlaceholder: u("EmptyPlaceholder"),
    FillerRow: u("FillerRow"),
    fixedFooterContent: r,
    fixedHeaderContent: o,
    itemContent: t,
    groupContent: n,
    ScrollerComponent: u("Scroller", "div"),
    scrollerRef: l,
    ScrollSeekPlaceholder: u("ScrollSeekPlaceholder"),
    TableBodyComponent: u("TableBody", "tbody"),
    TableComponent: u("Table", "table"),
    TableFooterComponent: u("TableFoot", "tfoot"),
    TableHeadComponent: u("TableHead", "thead"),
    TableRowComponent: u("TableRow", "tr"),
    GroupComponent: u("Group", "tr")
  };
}), Lr = /* @__PURE__ */ q(
  ([t, e]) => ({ ...t, ...e }),
  st(uo, kr)
), Or = ({ height: t }) => /* @__PURE__ */ G("tr", { children: /* @__PURE__ */ G("td", { style: { height: t } }) }), zr = ({ height: t }) => /* @__PURE__ */ G("tr", { children: /* @__PURE__ */ G("td", { style: { border: 0, height: t, padding: 0 } }) }), Br = { overflowAnchor: "none" }, Bn = { position: on(), zIndex: 2, overflowAnchor: "none" }, Fn = /* @__PURE__ */ E.memo(function({ showTopList: e = !1 }) {
  const n = U("listState"), o = U("computeItemKey"), r = U("firstItemIndex"), s = U("context"), i = U("isSeeking"), l = U("fixedHeaderHeight"), u = U("groupIndices").length > 0, f = U("itemContent"), d = U("groupContent"), g = U("ScrollSeekPlaceholder") ?? Or, h = U("GroupComponent"), m = U("TableRowComponent"), x = (e ? n.topItems : []).reduce((I, T, c) => (c === 0 ? I.push(T.size) : I.push(I[c - 1] + T.size), I), []);
  return (e ? n.topItems : n.items).map((I) => {
    const T = I.originalIndex, c = o(T + r, I.data, s), C = e ? T === 0 ? 0 : x[T - 1] : 0;
    return i ? /* @__PURE__ */ Kt(
      g,
      {
        ...rt(g, s),
        height: I.size,
        index: I.index,
        key: c,
        type: I.type || "item"
      }
    ) : I.type === "group" ? /* @__PURE__ */ Kt(
      h,
      {
        ...rt(h, s),
        "data-index": T,
        "data-item-index": I.index,
        "data-known-size": I.size,
        key: c,
        style: {
          ...Bn,
          top: l
        }
      },
      d(I.index, s)
    ) : /* @__PURE__ */ Kt(
      m,
      {
        ...rt(m, s),
        ...ho(m, I.data),
        "data-index": T,
        "data-item-index": I.index,
        "data-known-size": I.size,
        "data-item-group-index": I.groupIndex,
        key: c,
        style: e ? { ...Bn, top: l + C } : Br
      },
      u ? f(I.index, I.groupIndex, I.data, s) : f(I.index, I.data, s)
    );
  });
}), Fr = /* @__PURE__ */ E.memo(function() {
  const e = U("listState"), n = U("topItemsIndexes").length > 0, o = yt("sizeRanges"), r = U("useWindowScroll"), s = U("customScrollParent"), i = yt("windowScrollContainerState"), l = yt("scrollContainerState"), u = s || r ? i : l, f = U("trackItemSizes"), d = U("itemSize"), g = U("log"), { callbackRef: h, ref: m } = $n(
    o,
    d,
    f,
    u,
    g,
    void 0,
    s,
    !1,
    U("skipAnimationFrameInResizeObserver")
  ), [x, R] = E.useState(0);
  an("deviation", (z) => {
    x !== z && (m.current.style.marginTop = `${z}px`, R(z));
  });
  const I = yt("deviationCommitted");
  Le(() => {
    I(x);
  }, [x, I]);
  const T = U("EmptyPlaceholder"), c = U("FillerRow") ?? zr, C = U("TableBodyComponent"), S = U("paddingTopAddition"), w = U("statefulTotalCount"), L = U("context");
  if (w === 0 && T !== null && T !== void 0)
    return /* @__PURE__ */ G(T, { ...rt(T, L) });
  const P = (n ? e.topItems : []).reduce((z, F) => z + F.size, 0), a = e.offsetTop + S + x - P, p = e.offsetBottom, b = a > 0 ? /* @__PURE__ */ G(c, { context: L, height: a }, "padding-top") : null, O = p > 0 ? /* @__PURE__ */ G(c, { context: L, height: p }, "padding-bottom") : null;
  return /* @__PURE__ */ jt(C, { "data-testid": "virtuoso-item-list", ref: h, ...rt(C, L), children: [
    b,
    n && /* @__PURE__ */ G(Fn, { showTopList: !0 }),
    /* @__PURE__ */ G(Fn, {}),
    O
  ] });
}), Mr = ({ children: t }) => {
  const e = E.useContext(Ie), n = yt("viewportHeight"), o = yt("fixedItemHeight"), r = Ft(
    E.useMemo(() => ie(n, (s) => Lt(s, "height")), [n]),
    !0,
    U("skipAnimationFrameInResizeObserver")
  );
  return E.useEffect(() => {
    e && (n(e.viewportHeight), o(e.itemHeight));
  }, [e, n, o]), /* @__PURE__ */ G("div", { "data-viewport-type": "element", ref: r, style: ze(!1), children: t });
}, Vr = ({ children: t }) => {
  const e = E.useContext(Ie), n = yt("windowViewportRect"), o = yt("fixedItemHeight"), r = U("customScrollParent"), s = U("useWindowScroll"), i = Ye(
    n,
    r,
    U("skipAnimationFrameInResizeObserver")
  );
  return E.useEffect(() => {
    e && (o(e.itemHeight), n({ listHeight: 0, offsetTop: 0, visibleHeight: e.viewportHeight, visibleWidth: 100 }));
  }, [e, n, o]), /* @__PURE__ */ G("div", { "data-viewport-type": "window", ref: i, style: sn(!1, s), children: t });
}, Wr = /* @__PURE__ */ E.memo(function(e) {
  const n = U("useWindowScroll"), o = U("customScrollParent"), r = yt("fixedHeaderHeight"), s = yt("fixedFooterHeight"), i = U("fixedHeaderContent"), l = U("fixedFooterContent"), u = U("context"), f = Ft(
    E.useMemo(() => ie(r, (c) => Lt(c, "height")), [r]),
    !0,
    U("skipAnimationFrameInResizeObserver")
  ), d = Ft(
    E.useMemo(() => ie(s, (c) => Lt(c, "height")), [s]),
    !0,
    U("skipAnimationFrameInResizeObserver")
  ), g = o || n ? Gr : Pr, h = o || n ? Vr : Mr, m = U("TableComponent"), x = U("TableHeadComponent"), R = U("TableFooterComponent"), I = i ? /* @__PURE__ */ G(
    x,
    {
      ref: f,
      style: { position: "sticky", top: 0, zIndex: 2 },
      ...rt(x, u),
      children: i()
    },
    "TableHead"
  ) : null, T = l ? /* @__PURE__ */ G(
    R,
    {
      ref: d,
      style: { bottom: 0, position: "sticky", zIndex: 1 },
      ...rt(R, u),
      children: l()
    },
    "TableFoot"
  ) : null;
  return /* @__PURE__ */ G(g, { ...e, ...rt(g, u), children: /* @__PURE__ */ G(h, { children: /* @__PURE__ */ jt(m, { style: { borderSpacing: 0, overflowAnchor: "none" }, ...rt(m, u), children: [
    I,
    /* @__PURE__ */ G(Fr, {}, "TableBody"),
    T
  ] }) }) });
}), {
  Component: go,
  useEmitter: an,
  useEmitterValue: U,
  usePublisher: yt
} = /* @__PURE__ */ nn(
  Lr,
  {
    optional: {
      restoreStateFrom: "restoreStateFrom",
      context: "context",
      followOutput: "followOutput",
      firstItemIndex: "firstItemIndex",
      itemContent: "itemContent",
      groupContent: "groupContent",
      fixedHeaderContent: "fixedHeaderContent",
      fixedFooterContent: "fixedFooterContent",
      overscan: "overscan",
      increaseViewportBy: "increaseViewportBy",
      minOverscanItemCount: "minOverscanItemCount",
      totalCount: "totalCount",
      topItemCount: "topItemCount",
      initialTopMostItemIndex: "initialTopMostItemIndex",
      components: "components",
      groupCounts: "groupCounts",
      atBottomThreshold: "atBottomThreshold",
      atTopThreshold: "atTopThreshold",
      computeItemKey: "computeItemKey",
      defaultItemHeight: "defaultItemHeight",
      fixedGroupHeight: "fixedGroupHeight",
      // Must be set above 'fixedItemHeight'
      fixedItemHeight: "fixedItemHeight",
      itemSize: "itemSize",
      scrollSeekConfiguration: "scrollSeekConfiguration",
      data: "data",
      initialItemCount: "initialItemCount",
      initialScrollTop: "initialScrollTop",
      alignToBottom: "alignToBottom",
      useWindowScroll: "useWindowScroll",
      customScrollParent: "customScrollParent",
      scrollerRef: "scrollerRef",
      logLevel: "logLevel",
      skipAnimationFrameInResizeObserver: "skipAnimationFrameInResizeObserver"
    },
    methods: {
      scrollToIndex: "scrollToIndex",
      scrollIntoView: "scrollIntoView",
      scrollTo: "scrollTo",
      scrollBy: "scrollBy",
      getState: "getState"
    },
    events: {
      isScrolling: "isScrolling",
      endReached: "endReached",
      startReached: "startReached",
      rangeChanged: "rangeChanged",
      atBottomStateChange: "atBottomStateChange",
      atTopStateChange: "atTopStateChange",
      totalListHeightChanged: "totalListHeightChanged",
      itemsRendered: "itemsRendered",
      groupIndices: "groupIndices"
    }
  },
  Wr
), Pr = /* @__PURE__ */ ln({ useEmitter: an, useEmitterValue: U, usePublisher: yt }), Gr = /* @__PURE__ */ cn({ useEmitter: an, useEmitterValue: U, usePublisher: yt }), ls = go, cs = go, Mn = {
  bottom: 0,
  itemHeight: 0,
  items: [],
  itemWidth: 0,
  offsetBottom: 0,
  offsetTop: 0,
  top: 0
}, Ar = {
  bottom: 0,
  itemHeight: 0,
  items: [{ index: 0 }],
  itemWidth: 0,
  offsetBottom: 0,
  offsetTop: 0,
  top: 0
}, { ceil: Vn, floor: He, max: se, min: Pe, round: Wn } = Math;
function Pn(t, e, n) {
  return Array.from({ length: e - t + 1 }).map((o, r) => ({ data: n === null ? null : n[r + t], index: r + t }));
}
function _r(t) {
  return {
    ...Ar,
    items: t
  };
}
function Ce(t, e) {
  return t !== void 0 && t.width === e.width && t.height === e.height;
}
function Nr(t, e) {
  return t !== void 0 && t.column === e.column && t.row === e.row;
}
const Dr = /* @__PURE__ */ q(
  ([
    { increaseViewportBy: t, listBoundary: e, overscan: n, visibleRange: o },
    { footerHeight: r, headerHeight: s, scrollBy: i, scrollContainerState: l, scrollTo: u, scrollTop: f, smoothScrollTargetReached: d, viewportHeight: g },
    h,
    m,
    { didMount: x, propsReady: R },
    { customScrollParent: I, useWindowScroll: T, windowScrollBy: c, windowScrollContainerState: C, windowScrollTo: S, windowViewportRect: w },
    L
  ]) => {
    const P = y(0), a = y(0), p = y(Mn), b = y({ height: 0, width: 0 }), O = y({ height: 0, width: 0 }), z = K(), F = K(), N = y(0), X = y(null), M = y({ column: 0, row: 0 }), ft = K(), Y = K(), it = y(!1), ct = y(0), mt = y(!0), zt = y(!1), Rt = y(!1);
    Z(
      v(
        x,
        D(ct),
        V(([H, $]) => !$e($))
      ),
      () => {
        _(mt, !1);
      }
    ), Z(
      v(
        dt(x, mt, O, b, ct, zt),
        V(([H, $, j, lt, , tt]) => H && !$ && j.height !== 0 && lt.height !== 0 && !tt)
      ),
      ([, , , , H]) => {
        if (H === void 0) {
          _(mt, !0);
          return;
        }
        _(zt, !0), Je(1, () => {
          _(z, H);
        }), kt(v(f), () => {
          _(e, [0, 0]), _(mt, !0);
        });
      }
    ), B(
      v(
        Y,
        V((H) => H != null && H.scrollTop > 0),
        vt(0)
      ),
      a
    ), Z(
      v(
        x,
        D(Y),
        V(([, H]) => H != null)
      ),
      ([, H]) => {
        H && (_(b, H.viewport), _(O, H.item), _(M, H.gap), H.scrollTop > 0 && (_(it, !0), kt(v(f, qt(1)), ($) => {
          _(it, !1);
        }), _(u, { top: H.scrollTop })));
      }
    ), B(
      v(
        b,
        k(({ height: H }) => H)
      ),
      g
    ), B(
      v(
        dt(
          W(b, Ce),
          W(O, Ce),
          W(M, (H, $) => H !== void 0 && H.column === $.column && H.row === $.row),
          W(f)
        ),
        k(([H, $, j, lt]) => ({
          gap: j,
          item: $,
          scrollTop: lt,
          viewport: H
        }))
      ),
      ft
    ), B(
      v(
        dt(
          W(P),
          o,
          W(M, Nr),
          W(O, Ce),
          W(b, Ce),
          W(X),
          W(a),
          W(it),
          W(mt),
          W(ct)
        ),
        V(([, , , , , , , H]) => !H),
        k(
          ([
            H,
            [$, j],
            lt,
            tt,
            Q,
            ut,
            St,
            ,
            at,
            _t
          ]) => {
            const { column: Wt, row: oe } = lt, { height: xe, width: Be } = tt, { width: dn } = Q;
            if (St === 0 && (H === 0 || dn === 0))
              return Mn;
            if (Be === 0) {
              const gn = Qe(_t, H), vo = gn + Math.max(St - 1, 0);
              return _r(Pn(gn, vo, ut));
            }
            const ve = Io(dn, Be, Wt);
            let Zt, Nt;
            at ? $ === 0 && j === 0 && St > 0 ? (Zt = 0, Nt = St - 1) : (Zt = ve * He(($ + oe) / (xe + oe)), Nt = ve * Vn((j + oe) / (xe + oe)) - 1, Nt = Pe(H - 1, se(Nt, ve - 1)), Zt = Pe(Nt, se(0, Zt))) : (Zt = 0, Nt = -1);
            const fn = Pn(Zt, Nt, ut), { bottom: mn, top: hn } = Gn(Q, lt, tt, fn), pn = Vn(H / ve), xo = pn * xe + (pn - 1) * oe - mn;
            return { bottom: mn, itemHeight: xe, items: fn, itemWidth: Be, offsetBottom: xo, offsetTop: hn, top: hn };
          }
        )
      ),
      p
    ), B(
      v(
        X,
        V((H) => H !== null),
        k((H) => H.length)
      ),
      P
    ), B(
      v(
        dt(b, O, p, M),
        V(([H, $, { items: j }]) => j.length > 0 && $.height !== 0 && H.height !== 0),
        k(([H, $, { items: j }, lt]) => {
          const { bottom: tt, top: Q } = Gn(H, lt, $, j);
          return [Q, tt];
        }),
        ot(Jt)
      ),
      e
    );
    const wt = y(!1);
    B(
      v(
        f,
        D(wt),
        k(([H, $]) => $ || H !== 0)
      ),
      wt
    );
    const Se = Ct(
      v(
        dt(p, P),
        // A data publish rebuilds gridState before it updates totalCount. Skipping that intermediate step
        // avoids reporting the previous end index against the new data.
        V(([{ items: H }, $]) => {
          const j = et(X);
          return H.length > 0 && (j === null || j.length === $);
        }),
        D(wt),
        V(([[H, $], j]) => {
          const tt = H.items[H.items.length - 1].index === $ - 1;
          return (j || H.bottom > 0 && H.itemHeight > 0 && H.offsetBottom === 0 && H.items.length === $) && tt;
        }),
        // Keying on the data array lets replaced data with a previously reported length fire again, matching
        // the list. withLatestFrom(data) subscribes after gridState and would still hold the previous array.
        k(([[, H]]) => [H - 1, et(X)]),
        ot(Jt),
        k(([H]) => H)
      )
    ), ee = Ct(
      v(
        W(p),
        V(({ items: H }) => H.length > 0 && H[0].index === 0),
        vt(0),
        ot()
      )
    ), Bt = Ct(
      v(
        W(p),
        D(it),
        V(([{ items: H }, $]) => H.length > 0 && !$),
        k(([{ items: H }]) => ({
          endIndex: H[H.length - 1].index,
          startIndex: H[0].index
        })),
        ot(Zn),
        Vt(0)
      )
    );
    B(Bt, m.scrollSeekRangeChanged), B(
      v(
        z,
        D(b, O, P, M),
        k(([H, $, j, lt, tt]) => {
          const Q = eo(H), { align: ut, behavior: St, offset: at } = Q;
          let _t = Q.index;
          _t === "LAST" && (_t = lt - 1), _t = se(0, Pe(lt - 1, _t));
          let Wt = Ue($, tt, j, _t);
          return ut === "end" ? Wt = Wn(Wt - $.height + j.height) : ut === "center" && (Wt = Wn(Wt - $.height / 2 + j.height / 2)), at !== void 0 && at !== 0 && (Wt += at), { behavior: St, top: Wt };
        })
      ),
      u
    );
    const ne = pt(
      v(
        p,
        k((H) => H.offsetBottom + H.bottom)
      ),
      0
    );
    return B(
      v(
        w,
        k((H) => ({ height: H.visibleHeight, width: H.visibleWidth }))
      ),
      b
    ), {
      customScrollParent: I,
      // input
      data: X,
      deviation: N,
      footerHeight: r,
      gap: M,
      headerHeight: s,
      increaseViewportBy: t,
      initialItemCount: a,
      itemDimensions: O,
      overscan: n,
      restoreStateFrom: Y,
      scrollBy: i,
      scrollContainerState: l,
      scrollHeight: F,
      scrollTo: u,
      scrollToIndex: z,
      scrollTop: f,
      smoothScrollTargetReached: d,
      totalCount: P,
      useWindowScroll: T,
      viewportDimensions: b,
      windowScrollBy: c,
      windowScrollContainerState: C,
      windowScrollTo: S,
      windowViewportRect: w,
      ...m,
      // output
      gridState: p,
      horizontalDirection: Rt,
      initialTopMostItemIndex: ct,
      totalListHeight: ne,
      ...h,
      endReached: Se,
      propsReady: R,
      rangeChanged: Bt,
      startReached: ee,
      stateChanged: ft,
      stateRestoreInProgress: it,
      ...L
    };
  },
  st(tn, It, ge, lo, At, en, Gt)
);
function Io(t, e, n) {
  return se(1, He((t + n) / (He(e) + n)));
}
function Gn(t, e, n, o) {
  const { height: r } = n;
  if (r === void 0 || o.length === 0)
    return { bottom: 0, top: 0 };
  const s = Ue(t, e, n, o[0].index);
  return { bottom: Ue(t, e, n, o[o.length - 1].index) + r, top: s };
}
function Ue(t, e, n, o) {
  const r = Io(t.width, n.width, e.column), s = He(o / r), i = s * n.height + se(0, s - 1) * e.row;
  return i > 0 ? i + e.row : i;
}
const $r = /* @__PURE__ */ q(() => {
  const t = y((g) => `Item ${g}`), e = y({}), n = y(null), o = y("virtuoso-grid-item"), r = y("virtuoso-grid-list"), s = y(rn), i = y("div"), l = y(te), u = (g, h = null) => pt(
    v(
      e,
      k((m) => m[g]),
      ot()
    ),
    h
  ), f = y(!1), d = y(!1);
  return B(W(d), f), {
    components: e,
    computeItemKey: s,
    context: n,
    FooterComponent: u("Footer"),
    HeaderComponent: u("Header"),
    headerFooterTag: i,
    itemClassName: o,
    ItemComponent: u("Item", "div"),
    itemContent: t,
    listClassName: r,
    ListComponent: u("List", "div"),
    readyStateChanged: f,
    reportReadyState: d,
    ScrollerComponent: u("Scroller", "div"),
    scrollerRef: l,
    ScrollSeekPlaceholder: u("ScrollSeekPlaceholder", "div")
  };
}), Ur = /* @__PURE__ */ q(
  ([t, e]) => ({ ...t, ...e }),
  st(Dr, $r)
), Kr = /* @__PURE__ */ E.memo(function() {
  const e = nt("gridState"), n = nt("listClassName"), o = nt("itemClassName"), r = nt("itemContent"), s = nt("computeItemKey"), i = nt("isSeeking"), l = bt("scrollHeight"), u = nt("ItemComponent"), f = nt("ListComponent"), d = nt("ScrollSeekPlaceholder"), g = nt("context"), h = bt("itemDimensions"), m = bt("gap"), x = nt("log"), R = nt("stateRestoreInProgress"), I = bt("reportReadyState"), T = Ft(
    E.useMemo(
      () => (c) => {
        const C = c.parentElement.parentElement.scrollHeight;
        l(C);
        const S = c.firstChild;
        S !== null && h({ height: le(S, "height"), width: le(S, "width") }), m({
          column: An("column-gap", getComputedStyle(c).columnGap, x),
          row: An("row-gap", getComputedStyle(c).rowGap, x)
        });
      },
      [l, h, m, x]
    ),
    !0,
    !1
  );
  return Le(() => {
    e.itemHeight > 0 && e.itemWidth > 0 && I(!0);
  }, [e]), R ? null : /* @__PURE__ */ G(
    f,
    {
      className: n,
      ref: T,
      ...rt(f, g),
      "data-testid": "virtuoso-item-list",
      style: { paddingBottom: e.offsetBottom, paddingTop: e.offsetTop },
      children: e.items.map((c) => {
        const C = s(c.index, c.data, g);
        return i ? /* @__PURE__ */ G(
          d,
          {
            ...rt(d, g),
            height: e.itemHeight,
            index: c.index,
            width: e.itemWidth
          },
          C
        ) : /* @__PURE__ */ Kt(
          u,
          {
            ...rt(u, g),
            className: o,
            "data-index": c.index,
            key: C
          },
          r(c.index, c.data, g)
        );
      })
    }
  );
}), jr = E.memo(function() {
  const e = nt("HeaderComponent"), n = bt("headerHeight"), o = nt("headerFooterTag"), r = Ft(
    E.useMemo(
      () => (i) => {
        n(Lt(i, "height"));
      },
      [n]
    ),
    !0,
    !1
  ), s = nt("context");
  return e != null ? /* @__PURE__ */ G(o, { ref: r, children: /* @__PURE__ */ G(e, { ...rt(e, s) }) }) : null;
}), qr = E.memo(function() {
  const e = nt("FooterComponent"), n = bt("footerHeight"), o = nt("headerFooterTag"), r = Ft(
    E.useMemo(
      () => (i) => {
        n(Lt(i, "height"));
      },
      [n]
    ),
    !0,
    !1
  ), s = nt("context");
  return e != null ? /* @__PURE__ */ G(o, { ref: r, children: /* @__PURE__ */ G(e, { ...rt(e, s) }) }) : null;
}), Yr = ({ children: t }) => {
  const e = E.useContext(ao), n = bt("itemDimensions"), o = bt("viewportDimensions"), r = Ft(
    E.useMemo(
      () => (s) => {
        o({ height: le(s, "height"), width: le(s, "width") });
      },
      [o]
    ),
    !0,
    !1
  );
  return E.useEffect(() => {
    e && (o({ height: e.viewportHeight, width: e.viewportWidth }), n({ height: e.itemHeight, width: e.itemWidth }));
  }, [e, o, n]), /* @__PURE__ */ G("div", { ref: r, style: ze(!1), children: t });
}, Zr = ({ children: t }) => {
  const e = E.useContext(ao), n = bt("windowViewportRect"), o = bt("itemDimensions"), r = nt("customScrollParent"), s = nt("useWindowScroll"), i = Ye(n, r, !1);
  return E.useEffect(() => {
    e && (o({ height: e.itemHeight, width: e.itemWidth }), n({ listHeight: 0, offsetTop: 0, visibleHeight: e.viewportHeight, visibleWidth: e.viewportWidth }));
  }, [e, n, o]), /* @__PURE__ */ G("div", { ref: i, style: sn(!1, s), children: t });
}, Xr = /* @__PURE__ */ E.memo(function({ ...e }) {
  const n = nt("useWindowScroll"), o = nt("customScrollParent"), r = o || n ? ts : Qr, s = o || n ? Zr : Yr, i = nt("context");
  return /* @__PURE__ */ G(r, { ...e, ...rt(r, i), children: /* @__PURE__ */ jt(s, { children: [
    /* @__PURE__ */ G(jr, {}),
    /* @__PURE__ */ G(Kr, {}),
    /* @__PURE__ */ G(qr, {})
  ] }) });
}), {
  Component: Jr,
  useEmitter: So,
  useEmitterValue: nt,
  usePublisher: bt
} = /* @__PURE__ */ nn(
  Ur,
  {
    optional: {
      context: "context",
      totalCount: "totalCount",
      overscan: "overscan",
      itemContent: "itemContent",
      components: "components",
      computeItemKey: "computeItemKey",
      data: "data",
      initialItemCount: "initialItemCount",
      scrollSeekConfiguration: "scrollSeekConfiguration",
      headerFooterTag: "headerFooterTag",
      listClassName: "listClassName",
      itemClassName: "itemClassName",
      useWindowScroll: "useWindowScroll",
      customScrollParent: "customScrollParent",
      scrollerRef: "scrollerRef",
      logLevel: "logLevel",
      restoreStateFrom: "restoreStateFrom",
      initialTopMostItemIndex: "initialTopMostItemIndex",
      increaseViewportBy: "increaseViewportBy"
    },
    methods: {
      scrollTo: "scrollTo",
      scrollBy: "scrollBy",
      scrollToIndex: "scrollToIndex"
    },
    events: {
      isScrolling: "isScrolling",
      endReached: "endReached",
      startReached: "startReached",
      rangeChanged: "rangeChanged",
      atBottomStateChange: "atBottomStateChange",
      atTopStateChange: "atTopStateChange",
      stateChanged: "stateChanged",
      readyStateChanged: "readyStateChanged"
    }
  },
  Xr
), Qr = /* @__PURE__ */ ln({ useEmitter: So, useEmitterValue: nt, usePublisher: bt }), ts = /* @__PURE__ */ cn({ useEmitter: So, useEmitterValue: nt, usePublisher: bt });
function An(t, e, n) {
  return e !== "normal" && e?.endsWith("px") !== !0 && n(`${t} was not resolved to pixel value correctly`, e, gt.WARN), e === "normal" ? 0 : parseInt(e ?? "0", 10);
}
const us = Jr;
export {
  cs as GroupedTableVirtuoso,
  is as GroupedVirtuoso,
  gt as LogLevel,
  ls as TableVirtuoso,
  ss as Virtuoso,
  us as VirtuosoGrid,
  ao as VirtuosoGridMockContext,
  Ie as VirtuosoMockContext
};
