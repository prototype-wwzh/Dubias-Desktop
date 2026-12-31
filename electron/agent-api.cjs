var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  if (mod && typeof mod === "object" || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: true
        });
  }
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __toCommonJS = (from) => {
  var entry = (__moduleCache ??= new WeakMap).get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function") {
    for (var key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(entry, key))
        __defProp(entry, key, {
          get: __accessProp.bind(from, key),
          enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
        });
  }
  __moduleCache.set(from, entry);
  return entry;
};
var __moduleCache;
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};

// node_modules/.bun/fzstd@0.1.1/node_modules/fzstd/lib/index.js
var require_lib = __commonJS(function(exports2) {
  var ab = ArrayBuffer;
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i16 = Int16Array;
  var i32 = Int32Array;
  var slc = function(v, s, e) {
    if (u8.prototype.slice)
      return u8.prototype.slice.call(v, s, e);
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    var n = new u8(e - s);
    n.set(v.subarray(s, e));
    return n;
  };
  var fill = function(v, n, s, e) {
    if (u8.prototype.fill)
      return u8.prototype.fill.call(v, n, s, e);
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    for (;s < e; ++s)
      v[s] = n;
    return v;
  };
  var cpw = function(v, t, s, e) {
    if (u8.prototype.copyWithin)
      return u8.prototype.copyWithin.call(v, t, s, e);
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    while (s < e) {
      v[t++] = v[s++];
    }
  };
  exports2.ZstdErrorCode = {
    InvalidData: 0,
    WindowSizeTooLarge: 1,
    InvalidBlockType: 2,
    FSEAccuracyTooHigh: 3,
    DistanceTooFarBack: 4,
    UnexpectedEOF: 5
  };
  var ec = [
    "invalid zstd data",
    "window size too large (>2046MB)",
    "invalid block type",
    "FSE accuracy too high",
    "match distance too far back",
    "unexpected EOF"
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var rb = function(d, b, n) {
    var i = 0, o = 0;
    for (;i < n; ++i)
      o |= d[b++] << (i << 3);
    return o;
  };
  var b4 = function(d, b) {
    return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
  };
  var rzfh = function(dat, w) {
    var n3 = dat[0] | dat[1] << 8 | dat[2] << 16;
    if (n3 == 3126568 && dat[3] == 253) {
      var flg = dat[4];
      var ss = flg >> 5 & 1, cc = flg >> 2 & 1, df = flg & 3, fcf = flg >> 6;
      if (flg & 8)
        err(0);
      var bt = 6 - ss;
      var db = df == 3 ? 4 : df;
      var di = rb(dat, bt, db);
      bt += db;
      var fsb = fcf ? 1 << fcf : ss;
      var fss = rb(dat, bt, fsb) + (fcf == 1 && 256);
      var ws = fss;
      if (!ss) {
        var wb = 1 << 10 + (dat[5] >> 3);
        ws = wb + (wb >> 3) * (dat[5] & 7);
      }
      if (ws > 2145386496)
        err(1);
      var buf = new u8((w == 1 ? fss || ws : w ? 0 : ws) + 12);
      buf[0] = 1, buf[4] = 4, buf[8] = 8;
      return {
        b: bt + fsb,
        y: 0,
        l: 0,
        d: di,
        w: w && w != 1 ? w : buf.subarray(12),
        e: ws,
        o: new i32(buf.buffer, 0, 3),
        u: fss,
        c: cc,
        m: Math.min(131072, ws)
      };
    } else if ((n3 >> 4 | dat[3] << 20) == 25481893) {
      return b4(dat, 4) + 8;
    }
    err(0);
  };
  var msb = function(val) {
    var bits = 0;
    for (;1 << bits <= val; ++bits)
      ;
    return bits - 1;
  };
  var rfse = function(dat, bt, mal) {
    var tpos = (bt << 3) + 4;
    var al = (dat[bt] & 15) + 5;
    if (al > mal)
      err(3);
    var sz = 1 << al;
    var probs = sz, sym = -1, re = -1, i = -1, ht = sz;
    var buf = new ab(512 + (sz << 2));
    var freq = new i16(buf, 0, 256);
    var dstate = new u16(buf, 0, 256);
    var nstate = new u16(buf, 512, sz);
    var bb1 = 512 + (sz << 1);
    var syms = new u8(buf, bb1, sz);
    var nbits = new u8(buf, bb1 + sz);
    while (sym < 255 && probs > 0) {
      var bits = msb(probs + 1);
      var cbt = tpos >> 3;
      var msk = (1 << bits + 1) - 1;
      var val = (dat[cbt] | dat[cbt + 1] << 8 | dat[cbt + 2] << 16) >> (tpos & 7) & msk;
      var msk1fb = (1 << bits) - 1;
      var msv = msk - probs - 1;
      var sval = val & msk1fb;
      if (sval < msv)
        tpos += bits, val = sval;
      else {
        tpos += bits + 1;
        if (val > msk1fb)
          val -= msv;
      }
      freq[++sym] = --val;
      if (val == -1) {
        probs += val;
        syms[--ht] = sym;
      } else
        probs -= val;
      if (!val) {
        do {
          var rbt = tpos >> 3;
          re = (dat[rbt] | dat[rbt + 1] << 8) >> (tpos & 7) & 3;
          tpos += 2;
          sym += re;
        } while (re == 3);
      }
    }
    if (sym > 255 || probs)
      err(0);
    var sympos = 0;
    var sstep = (sz >> 1) + (sz >> 3) + 3;
    var smask = sz - 1;
    for (var s = 0;s <= sym; ++s) {
      var sf = freq[s];
      if (sf < 1) {
        dstate[s] = -sf;
        continue;
      }
      for (i = 0;i < sf; ++i) {
        syms[sympos] = s;
        do {
          sympos = sympos + sstep & smask;
        } while (sympos >= ht);
      }
    }
    if (sympos)
      err(0);
    for (i = 0;i < sz; ++i) {
      var ns = dstate[syms[i]]++;
      var nb = nbits[i] = al - msb(ns);
      nstate[i] = (ns << nb) - sz;
    }
    return [tpos + 7 >> 3, {
      b: al,
      s: syms,
      n: nbits,
      t: nstate
    }];
  };
  var rhu = function(dat, bt) {
    var i = 0, wc = -1;
    var buf = new u8(292), hb = dat[bt];
    var hw = buf.subarray(0, 256);
    var rc = buf.subarray(256, 268);
    var ri = new u16(buf.buffer, 268);
    if (hb < 128) {
      var _a = rfse(dat, bt + 1, 6), ebt = _a[0], fdt = _a[1];
      bt += hb;
      var epos = ebt << 3;
      var lb = dat[bt];
      if (!lb)
        err(0);
      var st1 = 0, st2 = 0, btr1 = fdt.b, btr2 = btr1;
      var fpos = (++bt << 3) - 8 + msb(lb);
      for (;; ) {
        fpos -= btr1;
        if (fpos < epos)
          break;
        var cbt = fpos >> 3;
        st1 += (dat[cbt] | dat[cbt + 1] << 8) >> (fpos & 7) & (1 << btr1) - 1;
        hw[++wc] = fdt.s[st1];
        fpos -= btr2;
        if (fpos < epos)
          break;
        cbt = fpos >> 3;
        st2 += (dat[cbt] | dat[cbt + 1] << 8) >> (fpos & 7) & (1 << btr2) - 1;
        hw[++wc] = fdt.s[st2];
        btr1 = fdt.n[st1];
        st1 = fdt.t[st1];
        btr2 = fdt.n[st2];
        st2 = fdt.t[st2];
      }
      if (++wc > 255)
        err(0);
    } else {
      wc = hb - 127;
      for (;i < wc; i += 2) {
        var byte = dat[++bt];
        hw[i] = byte >> 4;
        hw[i + 1] = byte & 15;
      }
      ++bt;
    }
    var wes = 0;
    for (i = 0;i < wc; ++i) {
      var wt = hw[i];
      if (wt > 11)
        err(0);
      wes += wt && 1 << wt - 1;
    }
    var mb = msb(wes) + 1;
    var ts = 1 << mb;
    var rem = ts - wes;
    if (rem & rem - 1)
      err(0);
    hw[wc++] = msb(rem) + 1;
    for (i = 0;i < wc; ++i) {
      var wt = hw[i];
      ++rc[hw[i] = wt && mb + 1 - wt];
    }
    var hbuf = new u8(ts << 1);
    var syms = hbuf.subarray(0, ts), nb = hbuf.subarray(ts);
    ri[mb] = 0;
    for (i = mb;i > 0; --i) {
      var pv = ri[i];
      fill(nb, i, pv, ri[i - 1] = pv + rc[i] * (1 << mb - i));
    }
    if (ri[0] != ts)
      err(0);
    for (i = 0;i < wc; ++i) {
      var bits = hw[i];
      if (bits) {
        var code = ri[bits];
        fill(syms, i, code, ri[bits] = code + (1 << mb - bits));
      }
    }
    return [bt, {
      n: nb,
      b: mb,
      s: syms
    }];
  };
  var dllt = rfse(/* @__PURE__ */ new u8([
    81,
    16,
    99,
    140,
    49,
    198,
    24,
    99,
    12,
    33,
    196,
    24,
    99,
    102,
    102,
    134,
    70,
    146,
    4
  ]), 0, 6)[1];
  var dmlt = rfse(/* @__PURE__ */ new u8([
    33,
    20,
    196,
    24,
    99,
    140,
    33,
    132,
    16,
    66,
    8,
    33,
    132,
    16,
    66,
    8,
    33,
    68,
    68,
    68,
    68,
    68,
    68,
    68,
    68,
    36,
    9
  ]), 0, 6)[1];
  var doct = rfse(/* @__PURE__ */ new u8([
    32,
    132,
    16,
    66,
    102,
    70,
    68,
    68,
    68,
    68,
    36,
    73,
    2
  ]), 0, 5)[1];
  var b2bl = function(b, s) {
    var len = b.length, bl = new i32(len);
    for (var i = 0;i < len; ++i) {
      bl[i] = s;
      s += 1 << b[i];
    }
    return bl;
  };
  var llb = /* @__PURE__ */ new u8((/* @__PURE__ */ new i32([
    0,
    0,
    0,
    0,
    16843009,
    50528770,
    134678020,
    202050057,
    269422093
  ])).buffer, 0, 36);
  var llbl = /* @__PURE__ */ b2bl(llb, 0);
  var mlb = /* @__PURE__ */ new u8((/* @__PURE__ */ new i32([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    16843009,
    50528770,
    117769220,
    185207048,
    252579084,
    16
  ])).buffer, 0, 53);
  var mlbl = /* @__PURE__ */ b2bl(mlb, 3);
  var dhu = function(dat, out, hu) {
    var len = dat.length, ss = out.length, lb = dat[len - 1], msk = (1 << hu.b) - 1, eb = -hu.b;
    if (!lb)
      err(0);
    var st = 0, btr = hu.b, pos = (len << 3) - 8 + msb(lb) - btr, i = -1;
    for (;pos > eb && i < ss; ) {
      var cbt = pos >> 3;
      var val = (dat[cbt] | dat[cbt + 1] << 8 | dat[cbt + 2] << 16) >> (pos & 7);
      st = (st << btr | val) & msk;
      out[++i] = hu.s[st];
      pos -= btr = hu.n[st];
    }
    if (pos != eb || i + 1 != ss)
      err(0);
  };
  var dhu4 = function(dat, out, hu) {
    var bt = 6;
    var ss = out.length, sz1 = ss + 3 >> 2, sz2 = sz1 << 1, sz3 = sz1 + sz2;
    dhu(dat.subarray(bt, bt += dat[0] | dat[1] << 8), out.subarray(0, sz1), hu);
    dhu(dat.subarray(bt, bt += dat[2] | dat[3] << 8), out.subarray(sz1, sz2), hu);
    dhu(dat.subarray(bt, bt += dat[4] | dat[5] << 8), out.subarray(sz2, sz3), hu);
    dhu(dat.subarray(bt), out.subarray(sz3), hu);
  };
  var rzb = function(dat, st, out) {
    var _a;
    var bt = st.b;
    var b0 = dat[bt], btype = b0 >> 1 & 3;
    st.l = b0 & 1;
    var sz = b0 >> 3 | dat[bt + 1] << 5 | dat[bt + 2] << 13;
    var ebt = (bt += 3) + sz;
    if (btype == 1) {
      if (bt >= dat.length)
        return;
      st.b = bt + 1;
      if (out) {
        fill(out, dat[bt], st.y, st.y += sz);
        return out;
      }
      return fill(new u8(sz), dat[bt]);
    }
    if (ebt > dat.length)
      return;
    if (btype == 0) {
      st.b = ebt;
      if (out) {
        out.set(dat.subarray(bt, ebt), st.y);
        st.y += sz;
        return out;
      }
      return slc(dat, bt, ebt);
    }
    if (btype == 2) {
      var b3 = dat[bt], lbt = b3 & 3, sf = b3 >> 2 & 3;
      var lss = b3 >> 4, lcs = 0, s4 = 0;
      if (lbt < 2) {
        if (sf & 1)
          lss |= dat[++bt] << 4 | (sf & 2 && dat[++bt] << 12);
        else
          lss = b3 >> 3;
      } else {
        s4 = sf;
        if (sf < 2)
          lss |= (dat[++bt] & 63) << 4, lcs = dat[bt] >> 6 | dat[++bt] << 2;
        else if (sf == 2)
          lss |= dat[++bt] << 4 | (dat[++bt] & 3) << 12, lcs = dat[bt] >> 2 | dat[++bt] << 6;
        else
          lss |= dat[++bt] << 4 | (dat[++bt] & 63) << 12, lcs = dat[bt] >> 6 | dat[++bt] << 2 | dat[++bt] << 10;
      }
      ++bt;
      var buf = out ? out.subarray(st.y, st.y + st.m) : new u8(st.m);
      var spl = buf.length - lss;
      if (lbt == 0)
        buf.set(dat.subarray(bt, bt += lss), spl);
      else if (lbt == 1)
        fill(buf, dat[bt++], spl);
      else {
        var hu = st.h;
        if (lbt == 2) {
          var hud = rhu(dat, bt);
          lcs += bt - (bt = hud[0]);
          st.h = hu = hud[1];
        } else if (!hu)
          err(0);
        (s4 ? dhu4 : dhu)(dat.subarray(bt, bt += lcs), buf.subarray(spl), hu);
      }
      var ns = dat[bt++];
      if (ns) {
        if (ns == 255)
          ns = (dat[bt++] | dat[bt++] << 8) + 32512;
        else if (ns > 127)
          ns = ns - 128 << 8 | dat[bt++];
        var scm = dat[bt++];
        if (scm & 3)
          err(0);
        var dts = [dmlt, doct, dllt];
        for (var i = 2;i > -1; --i) {
          var md = scm >> (i << 1) + 2 & 3;
          if (md == 1) {
            var rbuf = new u8([0, 0, dat[bt++]]);
            dts[i] = {
              s: rbuf.subarray(2, 3),
              n: rbuf.subarray(0, 1),
              t: new u16(rbuf.buffer, 0, 1),
              b: 0
            };
          } else if (md == 2) {
            _a = rfse(dat, bt, 9 - (i & 1)), bt = _a[0], dts[i] = _a[1];
          } else if (md == 3) {
            if (!st.t)
              err(0);
            dts[i] = st.t[i];
          }
        }
        var _b = st.t = dts, mlt = _b[0], oct = _b[1], llt = _b[2];
        var lb = dat[ebt - 1];
        if (!lb)
          err(0);
        var spos = (ebt << 3) - 8 + msb(lb) - llt.b, cbt = spos >> 3, oubt = 0;
        var lst = (dat[cbt] | dat[cbt + 1] << 8) >> (spos & 7) & (1 << llt.b) - 1;
        cbt = (spos -= oct.b) >> 3;
        var ost = (dat[cbt] | dat[cbt + 1] << 8) >> (spos & 7) & (1 << oct.b) - 1;
        cbt = (spos -= mlt.b) >> 3;
        var mst = (dat[cbt] | dat[cbt + 1] << 8) >> (spos & 7) & (1 << mlt.b) - 1;
        for (++ns;--ns; ) {
          var llc = llt.s[lst];
          var lbtr = llt.n[lst];
          var mlc = mlt.s[mst];
          var mbtr = mlt.n[mst];
          var ofc = oct.s[ost];
          var obtr = oct.n[ost];
          cbt = (spos -= ofc) >> 3;
          var ofp = 1 << ofc;
          var off = ofp + ((dat[cbt] | dat[cbt + 1] << 8 | dat[cbt + 2] << 16 | dat[cbt + 3] << 24) >>> (spos & 7) & ofp - 1);
          cbt = (spos -= mlb[mlc]) >> 3;
          var ml = mlbl[mlc] + ((dat[cbt] | dat[cbt + 1] << 8 | dat[cbt + 2] << 16) >> (spos & 7) & (1 << mlb[mlc]) - 1);
          cbt = (spos -= llb[llc]) >> 3;
          var ll = llbl[llc] + ((dat[cbt] | dat[cbt + 1] << 8 | dat[cbt + 2] << 16) >> (spos & 7) & (1 << llb[llc]) - 1);
          cbt = (spos -= lbtr) >> 3;
          lst = llt.t[lst] + ((dat[cbt] | dat[cbt + 1] << 8) >> (spos & 7) & (1 << lbtr) - 1);
          cbt = (spos -= mbtr) >> 3;
          mst = mlt.t[mst] + ((dat[cbt] | dat[cbt + 1] << 8) >> (spos & 7) & (1 << mbtr) - 1);
          cbt = (spos -= obtr) >> 3;
          ost = oct.t[ost] + ((dat[cbt] | dat[cbt + 1] << 8) >> (spos & 7) & (1 << obtr) - 1);
          if (off > 3) {
            st.o[2] = st.o[1];
            st.o[1] = st.o[0];
            st.o[0] = off -= 3;
          } else {
            var idx = off - (ll != 0);
            if (idx) {
              off = idx == 3 ? st.o[0] - 1 : st.o[idx];
              if (idx > 1)
                st.o[2] = st.o[1];
              st.o[1] = st.o[0];
              st.o[0] = off;
            } else
              off = st.o[0];
          }
          for (var i = 0;i < ll; ++i) {
            buf[oubt + i] = buf[spl + i];
          }
          oubt += ll, spl += ll;
          var stin = oubt - off;
          if (stin < 0) {
            var len = -stin;
            var bs = st.e + stin;
            if (len > ml)
              len = ml;
            for (var i = 0;i < len; ++i) {
              buf[oubt + i] = st.w[bs + i];
            }
            oubt += len, ml -= len, stin = 0;
          }
          for (var i = 0;i < ml; ++i) {
            buf[oubt + i] = buf[stin + i];
          }
          oubt += ml;
        }
        if (oubt != spl) {
          while (spl < buf.length) {
            buf[oubt++] = buf[spl++];
          }
        } else
          oubt = buf.length;
        if (out)
          st.y += oubt;
        else
          buf = slc(buf, 0, oubt);
      } else if (out) {
        st.y += lss;
        if (spl) {
          for (var i = 0;i < lss; ++i) {
            buf[i] = buf[spl + i];
          }
        }
      } else if (spl)
        buf = slc(buf, spl);
      st.b = ebt;
      return buf;
    }
    err(2);
  };
  var cct = function(bufs, ol) {
    if (bufs.length == 1)
      return bufs[0];
    var buf = new u8(ol);
    for (var i = 0, b = 0;i < bufs.length; ++i) {
      var chk = bufs[i];
      buf.set(chk, b);
      b += chk.length;
    }
    return buf;
  };
  function decompress(dat, buf) {
    var bufs = [], nb = +!buf;
    var bt = 0, ol = 0;
    for (;dat.length; ) {
      var st = rzfh(dat, nb || buf);
      if (typeof st == "object") {
        if (nb) {
          buf = null;
          if (st.w.length == st.u) {
            bufs.push(buf = st.w);
            ol += st.u;
          }
        } else {
          bufs.push(buf);
          st.e = 0;
        }
        for (;!st.l; ) {
          var blk = rzb(dat, st, buf);
          if (!blk)
            err(5);
          if (buf)
            st.e = st.y;
          else {
            bufs.push(blk);
            ol += blk.length;
            cpw(st.w, 0, blk.length);
            st.w.set(blk, st.w.length - blk.length);
          }
        }
        bt = st.b + st.c * 4;
      } else
        bt = st;
      dat = dat.subarray(bt);
    }
    return cct(bufs, ol);
  }
  exports2.decompress = decompress;
  var Decompress = /* @__PURE__ */ function() {
    function Decompress(ondata) {
      this.ondata = ondata;
      this.c = [];
      this.l = 0;
      this.z = 0;
    }
    Decompress.prototype.push = function(chunk, final) {
      if (typeof this.s == "number") {
        var sub = Math.min(chunk.length, this.s);
        chunk = chunk.subarray(sub);
        this.s -= sub;
      }
      var sl = chunk.length;
      var ncs = sl + this.l;
      if (!this.s) {
        if (final) {
          if (!ncs) {
            this.ondata(new u8(0), true);
            return;
          }
          if (ncs < 5)
            err(5);
        } else if (ncs < 18) {
          this.c.push(chunk);
          this.l = ncs;
          return;
        }
        if (this.l) {
          this.c.push(chunk);
          chunk = cct(this.c, ncs);
          this.c = [];
          this.l = 0;
        }
        if (typeof (this.s = rzfh(chunk)) == "number")
          return this.push(chunk, final);
      }
      if (typeof this.s != "number") {
        if (ncs < (this.z || 3)) {
          if (final)
            err(5);
          this.c.push(chunk);
          this.l = ncs;
          return;
        }
        if (this.l) {
          this.c.push(chunk);
          chunk = cct(this.c, ncs);
          this.c = [];
          this.l = 0;
        }
        if (!this.z && ncs < (this.z = chunk[this.s.b] & 2 ? 4 : 3 + (chunk[this.s.b] >> 3 | chunk[this.s.b + 1] << 5 | chunk[this.s.b + 2] << 13))) {
          if (final)
            err(5);
          this.c.push(chunk);
          this.l = ncs;
          return;
        } else
          this.z = 0;
        for (;; ) {
          var blk = rzb(chunk, this.s);
          if (!blk) {
            if (final)
              err(5);
            var adc = chunk.subarray(this.s.b);
            this.s.b = 0;
            this.c.push(adc), this.l += adc.length;
            return;
          } else {
            this.ondata(blk, false);
            cpw(this.s.w, 0, blk.length);
            this.s.w.set(blk, this.s.w.length - blk.length);
          }
          if (this.s.l) {
            var rest = chunk.subarray(this.s.b);
            this.s = this.s.c * 4;
            this.push(rest, final);
            return;
          }
        }
      } else if (final)
        err(5);
    };
    return Decompress;
  }();
  exports2.Decompress = Decompress;
});

// agent/index.ts
var exports_agent = {};
__export(exports_agent, {
  DEFAULT_API_PORT: () => DEFAULT_API_PORT,
  MCP_TOOLS: () => MCP_TOOLS,
  SERVICE_NAME: () => SERVICE_NAME,
  analyzeReplies: () => analyzeReplies,
  createContext: () => createContext,
  createMcpServer: () => createMcpServer,
  deleteProfile: () => deleteProfile,
  detectModel: () => detectModel,
  listModels: () => listModels,
  listProfiles: () => listProfiles,
  listReferenceModels: () => listReferenceModels,
  resolveDataDir: () => resolveDataDir,
  runMcpStdio: () => runMcpStdio,
  sanitizeOutput: () => sanitizeOutput,
  saveProfile: () => saveProfile,
  startAgentHttpServer: () => startAgentHttpServer
});
module.exports = __toCommonJS(exports_agent);

// agent/core.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_os = __toESM(require("node:os"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_fzstd = __toESM(require_lib(), 1);

// shared/detector-codec.ts
function decodeDetector(data) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const headerLength = view.getUint32(0, true), start = Math.ceil((4 + headerLength) / 4) * 4;
  const count = (data.length - start) / 4;
  const raw = new Uint8Array(count * 4);
  for (let i = 0;i < count; i++)
    for (let b = 0;b < 4; b++)
      raw[i * 4 + b] = data[start + b * count + i];
  const little = new DataView(raw.buffer), floats = new Float32Array(count);
  for (let i = 0;i < count; i++)
    floats[i] = little.getFloat32(i * 4, true);
  return JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + headerLength)), (_, value) => value && typeof value === "object" && ("$f32" in value) ? Array.from(floats.subarray(value.$f32, value.$f32 + value.n)) : value);
}

// shared/fingerprint-core.js
var VALUE_MIN = 1;
var VALUE_MAX = 355;
var DIMENSION = VALUE_MAX - VALUE_MIN + 1;
var ALPHA = 0.5;
function parseNumbers(text) {
  const runs = [];
  let current = [];
  let previousEnd = 0;
  for (const match of String(text).matchAll(/\d+/g)) {
    const separator = String(text).slice(previousEnd, match.index);
    const value = Number(match[0]);
    if (current.length && /\p{L}/u.test(separator)) {
      runs.push(current);
      current = [];
    }
    if (value >= VALUE_MIN && value <= VALUE_MAX)
      current.push(value);
    previousEnd = match.index + match[0].length;
  }
  if (current.length)
    runs.push(current);
  return runs.reduce((best, run) => run.length > best.length ? run : best, []);
}
function requestedNumbers(numbers, expectedCount) {
  return expectedCount > 0 ? numbers.slice(0, expectedCount) : numbers;
}
function countNumbers(numbers) {
  const counts = Array(DIMENSION).fill(0);
  numbers.forEach((number) => {
    counts[number - VALUE_MIN] += 1;
  });
  return counts;
}
function hellingerFeature(counts) {
  const total = counts.reduce((sum, value) => sum + value, 0) + ALPHA * DIMENSION;
  return counts.map((value) => Math.sqrt((value + ALPHA) / total));
}
function splitIntoFour(values) {
  const base = Math.floor(values.length / 4);
  const remainder = values.length % 4;
  const chunks = [];
  let start = 0;
  for (let index = 0;index < 4; index += 1) {
    const size = base + (index < remainder ? 1 : 0);
    chunks.push(values.slice(start, start + size));
    start += size;
  }
  return chunks;
}
function orderedBlockFeature(numbers) {
  const pieces = [];
  for (const chunk of splitIntoFour(numbers)) {
    const bins = Array(16).fill(0.5);
    for (const value of chunk) {
      const index = Math.min(15, Math.floor((value - 1) / 355 * 16));
      bins[index] += 1;
    }
    const total = bins.reduce((sum, value) => sum + value, 0);
    pieces.push(...bins.map((value) => Math.sqrt(value / total)));
  }
  const lastDigits = Array(10).fill(0.5);
  numbers.forEach((value) => {
    lastDigits[value % 10] += 1;
  });
  const lastTotal = lastDigits.reduce((sum, value) => sum + value, 0);
  pieces.push(...lastDigits.map((value) => Math.sqrt(value / lastTotal)));
  return pieces;
}

// shared/rerank-wasm.ts
var rerank_wasm_default = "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wIAANgLorMCAAEEAQdyswIAANgLkrMCAAEEAQeSswIAANgLwrMCAAEEAQeSswIAANgLsrMCAAEEAQeyswIAANgL4rMCAAEEAQeyswIAANgL0rMCAAEEAQfSswIAANgKArcCAAEEAQfSswIAANgL8rMCAAEEAQfyswIAANgKIrcCAAEEAQfyswIAANgKErcCAAEEAQYStwIAANgKQrcCAAEEAQYStwIAANgKMrcCAAEEAQYytwIAANgKYrcCAAEEAQYytwIAANgKUrcCAAEEAQZStwIAANgKgrcCAAEEAQZytwIAANgKorcCAAEEAQZStwIAANgKcrcCAAEEAQaStwIAANgKwrcCAAEEAQZytwIAANgKkrcCAAEEAQaytwIAANgK4rcCAAEEAQaStwIAANgKsrcCAAEEAQbStwIAANgLArcCAAEEAQaytwIAANgK0rcCAAEEAQbytwIAANgLIrcCAAEEAQbStwIAANgK8rcCAAEEAQcStwIAANgLQrcCAAEEAQbytwIAANgLErcCAAEEAQcytwIAANgLYrcCAAEEAQcStwIAANgLMrcCAAEEAQdStwIAANgLgrcCAAEEAQcytwIAANgLUrcCAAEEAQdytwIAANgLorcCAAEEAQdStwIAANgLcrcCAAEEAQeStwIAANgLwrcCAAEEAQdytwIAANgLkrcCAAEEAQeytwIAANgL4rcCAAEEAQeStwIAANgLsrcCAAEEAQfStwIAANgKArsCAAEEAQeytwIAANgL0rcCAAEEAQfytwIAANgKIrsCAAEEAQfStwIAANgL8rcCAAEEAQYSuwIAANgKQrsCAAEEAQfytwIAANgKErsCAAEEAQYyuwIAANgKYrsCAAEEAQYSuwIAANgKMrsCAAEEAIAZBD2pBeHEiAEF4aiICNgKwrsCAAEEAQYyuwIAANgKUrsCAAEEAIAYgAGsgCUFYaiIAakEIaiIINgKorsCAACACIAhBAXI2AgQgBiAAakEoNgIEQQBBgICAATYCvK7AgAAMCAsgAiAGTw0AIAggAksNACAAKAIMIghBAXENACAIQQF2IAVGDQMLQQBBACgCwK7AgAAiACAGIAAgBkkbNgLArsCAACAGIAlqIQhBhKzAgAAhAAJAAkACQANAIAAoAgAiByAIRg0BIAAoAggiAA0ADAILCyAAKAIMIghBAXENACAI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v39KaiANQQFqLAAAQb9/SmogDUECaiwAAEG/f0pqIA1BA2osAABBv39KaiEHIAwgC0EEaiILRw0ACyAKRQ0BCyACIAtqIQ0DQCAHIA0sAABBv39KaiEHIA1BAWohDSAKQX9qIgoNAAsLIAcgCWohCQsgCEEtIAEbIQwCQAJAIAkgAC8BDCIBTw0AAkACQAJAIAZBgICACHENACABIAlrIQhBACEHQQAhAQJAAkACQCAGQR12QQNxDgQCAAEAAgsgCCEBDAELIAhB/v8DcUEBdiEBCyAGQf///wBxIQkgACgCBCELIAAoAgAhCgNAIAdB//8DcSABQf//A3FPDQJBASENIAdBAWohByAKIAkgCygCEBGDgICAAICAgIAARQ0ADAULCyAAIAApAggiDqdBgICA/3lxQbCAgIACcjYCCEEBIQ0gACgCACIKIAAoAgQiCyAMIAIgAxCigYCAAA0DQQAhByABIAlrQf//A3EhAgNAIAdB//8DcSACTw0CQQEhDSAHQQFqIQcgCkEwIAsoAhARg4CAgACAgICAAEUNAAwECwtBASENIAogCyAMIAIgAxCigYCAAA0CIAogBCAFIAsoAgwRgoCAgACAgICAAA0CQQAhByAIIAFrQf//A3EhAANAIAdB//8DcSICIABJIQ0gAiAATw0DIAdBAWohByAKIAkgCygCEBGDgICAAICAgIAARQ0ADAMLC0EBIQ0gCiAEIAUgCygCDBGCgICAAICAgIAADQEgACAONwIIQQAPC0EBIQ0gACgCACIHIAAoAgQiCiAMIAIgAxCigYCAAA0AIAcgBCAFIAooAgwRgoCAgACAgICAACENCyANC+sGAQh/AkACQCABIABBA2pBfHEiAiAAayIDSQ0AIAEgA2siBEECdiIFRQ0AIARBA3EhBkEAIQdBACEBAkAgAiAARg0AQQAhCEEAIQECQCAAIAJrIglBfEsNAEEAIQhBACEBA0AgASAAIAhqIgIsAABBv39KaiACQQFqLAAAQb9/SmogAkECaiwAAEG/f0pqIAJBA2osAABBv39KaiEBIAhBBGoiCA0ACwsgACAIaiECA0AgASACLAAAQb9/SmohASACQQFqIQIgCUEBaiIJDQALCyAAIANqIQkCQCAGRQ0AIAkgBEH8////B3FqIgIsAABBv39KIQcgBkEBRg0AIAcgAiwAAUG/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AykDaCECIAMpA2AhAAJAIAYgAWoiBkE+TQ0AAkAgASAFakG/f2oiAUE/bkEBcQ0AIANB0ABqIAogBCACQgAQr4GAgAAgBkFBaiEGIAMpA1ggAEIBiHwhAiADKQNQIQALIAFBP0kNAANAIANBwABqIAogBCACQgAQr4GAgAAgA0EwaiAKIAQgAEIBiCADKQNIfEIAEK+BgIAAIAMpAzggAykDQEIBiHwhAiADKQMwIQAgBkGCf2oiBkE+Sw0ACwsgA0EgaiAAIAIgBhC2gYCAACADQRBqIAogBCACIAZBP3OtiEIAEK+BgIAAIAMgAykDGCADKQMoQv///////////wCDfCADKQMQIgIgAykDIEJ+g3wgAlStfEICfEIAIAlCABCvgYCAACADKQMIIgJCACAIIAggAlYbfSAHiCECDAELQgAhAiABQcAATw0AIAQgACABrYaDIQILIANBkAFqJICAgIAAIAIPCwAL7QQDAX8HfgR/I4CAgIAAQSBrIgIkgICAgAACQAJAAkACQAJAIAC9IgNCgICAgICAgPj/AINCgICAgICAgPj/AFENAEIAIAG9IgR9QoCAgICAgID4/wCDUA0AIANC////////////AIMiBSAEQv///////////wCDIgZUDQQCQCAFQgAgBUKAgICAgICAeHwiBCAEIAVWGyIHQoCAgICAgID4/wCDfSIFIAZCACAGQoCAgICAgIB4fCIEIAQgBlYbIghCgICAgICAgPj/AIMiCX0iBEIBhlQNACAGIAlRDQIgBSAEgiEFCwJAIAdCNIgiBqciCiAIQjSIIgenIgtrIgxBH0sNAAJAIAYgB1ENACAMQQNxIQ0CQCALIAprQXxLDQAgDEEccSEMA0AgBUIAIAQgBSAEVBt9QgGGIgVCACAEIAUgBFQbfUIBhiIFQgAgBCAFIARUG31CAYYiBUIAIAQgBSAEVBt9QgGGIQUgDEF8aiIMDQALIA1FDQELQQAgDWshDANAIAVCACAEIAUgBFQbfUIBhiEFIAxBAWoiDA0ACwsgBUIAIAQgBSAEVBt9IQQMBAsgDEHAAE8NAiACQRBqIAVCACAMELaBgIAAIAQgAikDGCIGWA0CIAIgAikDECAGIARCABCxgYCAACACKQMAIQQMAwsgACABoiIAIACjIQAMAwsACyAFIAwgBBC3gYCAACEECyADQoCAgICAgICAgH+DIQUCQCAEUA0AIAtBNCAEeadBP3NrIgwgCyAMIAtJGyIMa61CNIYgBXwgBCAMrYZ8vyEADAELIAW/IQALIAJBIGokgICAgAAgAAsMACAAIAEQuIGAgAALC5IqAgBBgIDAAAvgKRZzbGljZSBpbmRleCBzdGFydHMgYXQgwA0gYnV0IGVuZHMgYXQgwAAgaW5kZXggb3V0IG9mIGJvdW5kczogdGhlIGxlbiBpcyDAEiBidXQgdGhlIGluZGV4IGlzIMAAEnJhbmdlIHN0YXJ0IGluZGV4IMAiIG91dCBvZiByYW5nZSBmb3Igc2xpY2Ugb2YgbGVuZ3RoIMAAEHJhbmdlIGVuZCBpbmRleCDAIiBvdXQgb2YgcmFuZ2UgZm9yIHNsaWNlIG9mIGxlbmd0aCDAAEhjYW5ub3QgYWNjZXNzIGEgVGhyZWFkIExvY2FsIFN0b3JhZ2UgdmFsdWUgZHVyaW5nIG9yIGFmdGVyIGRlc3RydWN0aW9uOiDAAC9ydXN0L2RlcHMvaGFzaGJyb3duLTAuMTcuMS9zcmMvcmF3LnJzAHNoYXJlZC8uLi9zZGsvcnVzdC9zcmMvcmVyYW5rL2NvbnRleHQucnMAL3J1c3RjLzg4ZDllMTJhZTE3OGZhYjBmYjVjYzA1MGE5NGRhODU2ODVkNDQ5ZWEvbGlicmFyeS9jb3JlL3NyYy9zbGljZS9zb3J0L3NoYXJlZC9zbWFsbHNvcnQucnMAL1VzZXJzL2lrYWxlaW8vLnJ1c3R1cC90b29sY2hhaW5zL3N0YWJsZS1hYXJjaDY0LWFwcGxlLWRhcndpbi9saWIvcnVzdGxpYi9zcmMvcnVzdC9saWJyYXJ5L3N0ZC9zcmMvc3lzL3RocmVhZF9sb2NhbC9ub190aHJlYWRzLnJzAC9ydXN0Yy84OGQ5ZTEyYWUxNzhmYWIwZmI1Y2MwNTBhOTRkYTg1Njg1ZDQ0OWVhL2xpYnJhcnkvc3RkL3NyYy9zeXMvc3luYy9yd2xvY2svbm9fdGhyZWFkcy5ycwAvVXNlcnMvaWthbGVpby8ucnVzdHVwL3Rvb2xjaGFpbnMvc3RhYmxlLWFhcmNoNjQtYXBwbGUtZGFyd2luL2xpYi9ydXN0bGliL3NyYy9ydXN0L2xpYnJhcnkvY29yZS9zcmMvc2xpY2Uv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";

// shared/rerank.ts
var instance;
function kernel() {
  if (!instance) {
    const bytes = Uint8Array.from(atob(rerank_wasm_default), (c) => c.charCodeAt(0));
    instance = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  }
  return instance;
}
function packGroup(answers) {
  return answers.flatMap((values) => [values.length, ...values]);
}
function rerank(scores, answers, references, version) {
  if (answers.length !== 3 || answers.some((x) => x.length < 80))
    return scores;
  const top = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]).slice(0, 4);
  const query = packGroup(answers);
  const size = 1 + top.reduce((n, i) => n + references[i].length, 0) + query.length;
  const api = kernel();
  const offset = api.allocate(size);
  const input = new Uint32Array(api.memory.buffer, offset, size);
  input[0] = top.length;
  let pos = 1;
  for (const i of top) {
    input.set(references[i], pos);
    pos += references[i].length;
  }
  input.set(query, pos);
  const output = version === 2 ? api.adjust_v2() : api.adjust();
  if (!output)
    throw new Error("Invalid reference groups for shortlist ranking.");
  const delta = new Float64Array(api.memory.buffer, output, top.length);
  const ranking = scores.slice();
  top.forEach((i, j) => {
    ranking[i] += delta[j];
  });
  if (!ranking.every(Number.isFinite))
    throw new Error("Invalid shortlist ranking.");
  return ranking;
}

// shared/positional.ts
var POSITIONAL_WEIGHTS = [0.6, 0.15, 0.125, 0.125];
var CENTRES = Array.from({ length: 24 }, (_, i) => 1 + i * 354 / 23);
var LAGS = [1, 2, 3, 5, 8, 13, 21, 34];
var mean = (values) => values.reduce((sum, x) => sum + x, 0) / values.length;
var fraction = (length, test) => {
  let hits = 0;
  for (let i = 0;i < length; i++)
    if (test(i))
      hits++;
  return hits / length;
};
function positionKernel(x) {
  const n = x.length, out = Array(34 * 3).fill(0);
  x.forEach((value, position) => {
    const t = (position + 0.5) * 2 / n - 1, basis = [t, 0.5 * (3 * t * t - 1), 0.5 * (5 * t ** 3 - 3 * t)];
    const features = [
      ...CENTRES.map((centre) => Math.exp(-0.5 * ((value - centre) / 20) ** 2)),
      ...Array.from({ length: 10 }, (_, digit) => digit === value % 10 ? 1 : 0)
    ];
    features.forEach((weight, k) => basis.forEach((b, j) => {
      out[k * 3 + j] += weight * b / n;
    }));
  });
  return out;
}
function centredTransitions(symbols, bins) {
  const joint = Array(bins * bins).fill(0.5), total = symbols.length - 1 + 0.5 * bins * bins;
  for (let i = 1;i < symbols.length; i++)
    joint[symbols[i - 1] * bins + symbols[i]] += 1;
  for (let i = 0;i < joint.length; i++)
    joint[i] /= total;
  const rows = Array.from({ length: bins }, (_, a) => joint.slice(a * bins, a * bins + bins).reduce((s, v) => s + v, 0));
  const columns = Array.from({ length: bins }, (_, b) => rows.reduce((s, _, a) => s + joint[a * bins + b], 0));
  return joint.map((value, i) => value - rows[Math.floor(i / bins)] * columns[i % bins]);
}
function sequenceFeatures(x) {
  const n = x.length, m = mean(x), sd = Math.max(Math.sqrt(mean(x.map((v) => (v - m) ** 2))), 1);
  const s = x.map((v) => (v - m) / sd), out = [];
  for (const lag of LAGS) {
    const count = n - lag, d = Array.from({ length: count }, (_, i) => x[i + lag] - x[i]);
    out.push(mean(d.map((_, i) => s[i + lag] * s[i])), mean(d.map(Math.abs)) / 355, fraction(count, (i) => d[i] > 0), fraction(count, (i) => d[i] === 0), fraction(count, (i) => Math.abs(d[i]) <= 5), fraction(count, (i) => Math.abs(d[i]) <= 20));
  }
  out.push(...centredTransitions(x.map((v) => Math.min(7, Math.floor((v - 1) * 8 / 355))), 8));
  out.push(...centredTransitions(x.map((v) => v % 10), 10));
  const difference = Array.from({ length: n - 1 }, (_, i) => x[i + 1] - x[i]);
  const zStep = Array.from({ length: n - 1 }, (_, i) => Math.abs(s[i + 1] - s[i]));
  out.push(fraction(n - 2, (i) => Math.sign(difference[i + 1]) === Math.sign(difference[i])), fraction(n - 2, (i) => difference[i + 1] === difference[i]), fraction(n - 1, (i) => x[i] % 10 === x[i + 1] % 10), fraction(n - 1, (i) => zStep[i] > 1), fraction(n - 1, (i) => zStep[i] > 2));
  const buckets = x.map((v) => Math.min(15, Math.floor((v - 1) * 16 / 355)));
  for (const width of [4, 8, 16]) {
    let sum = 0;
    for (let i = 0;i + width <= n; i++)
      sum += new Set(buckets.slice(i, i + width)).size / width;
    out.push(sum / (n - width + 1));
  }
  return out;
}
function positionalFeatures(numbers) {
  return [hellingerFeature(countNumbers(numbers)), orderedBlockFeature(numbers), positionKernel(numbers), sequenceFeatures(numbers)];
}
function positionalDecision(numbers, head) {
  const parts = positionalFeatures(numbers);
  const x = parts.flatMap((block, j) => {
    const p = head.params[j], scaled = block.map((v, i) => (v - p.mean[i]) / p.scale[i]);
    const length = Math.max(Math.sqrt(scaled.reduce((sum, v) => sum + v * v, 0)), 0.000000000001);
    return scaled.map((v) => v / length * Math.sqrt(POSITIONAL_WEIGHTS[j]));
  });
  return head.weights.map((row, k) => row.reduce((sum, w, i) => sum + w * x[i], head.bias[k]));
}

// shared/shared-detector.ts
var dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
var mean2 = (a) => a.reduce((sum, x) => sum + x, 0) / a.length;
var norm = (a) => {
  const n = Math.max(Math.sqrt(dot(a, a)), 0.000000000001);
  return a.map((x) => x / n);
};
var z = (a) => {
  const m = mean2(a), s = Math.max(Math.sqrt(mean2(a.map((x) => (x - m) ** 2))), 0.000000000001);
  return a.map((x) => (x - m) / s);
};
var columnMean = (a) => a[0].map((_, i) => mean2(a.map((r) => r[i])));
var median = (a) => {
  const v = [...a].sort((x, y) => x - y), i = Math.floor(v.length / 2);
  return v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2;
};
var blocks = (n) => [hellingerFeature(countNumbers(n)), orderedBlockFeature(n)];
var transform = (b, p) => b.flatMap((v, j) => norm(v.map((x, i) => (x - p[j].mean[i]) / p[j].scale[i])).map((x) => x * Math.sqrt(j === 0 ? 0.75 : 0.25)));
var centered = (v, p) => v.map((x, i) => (x - p.feature_mean[i]) / p.feature_scale[i]);
var subtract = (v, b) => {
  const coefficients = b.map((row) => dot(v, row));
  return v.map((x, i) => x - b.reduce((sum, row, j) => sum + coefficients[j] * row[i], 0));
};
var referenceNorms = new WeakMap;
function nearest(x, references) {
  let norms = referenceNorms.get(references);
  if (!norms) {
    norms = references.map((r) => dot(r, r));
    referenceNorms.set(references, norms);
  }
  const xx = dot(x, x);
  return mean2(references.map((r, i) => Math.max(0, xx + norms[i] - 2 * dot(x, r))).sort((a, b) => a - b).slice(0, 7));
}
function baseline(b, bank) {
  const { hellinger: h, ordered_blocks: o } = bank;
  const hUnit = norm(subtract(centered(b[0], h), h.nuisance_basis));
  const marginal = h.centroids.map((row) => dot(hUnit, row));
  const oCentered = centered(b[1], o), raw = norm(oCentered), projected = norm(subtract(oCentered, o.nuisance_basis));
  const templates = o.centroids.map((_, i) => Math.max(...o.environment_centroids.map((rows) => dot(raw, rows[i]))));
  const nuisance = o.centroids.map((row) => dot(projected, row));
  const tz = z(templates), nz = z(nuisance), ordered = z(tz.map((v, i) => 0.5 * v + 0.5 * nz[i])), mz = z(marginal);
  return mz.map((v, i) => 0.5 * v + 0.5 * ordered[i]);
}
function supportsSharedDetector(bank, artifact) {
  return artifact.schema === "shared-detector-v2" && bank.built_at === artifact.bank_built_at && bank.models.length === artifact.model_ids.length && bank.models.every((m, i) => m.id === artifact.model_ids[i] && m.response_count === artifact.response_counts[i]);
}
function rankingTemperature(artifact) {
  const head = artifact.calibration;
  if (!artifact.rerank)
    return head?.tau;
  return artifact.rerank_version === 2 ? head?.transition_tau : head?.rerank_tau;
}
function calibrateRanking(ranking, artifact) {
  const head = artifact.calibration, binding = head?.binding;
  const tau = rankingTemperature(artifact);
  if (tau === undefined || !head || !binding || head.schema !== "shared-confidence-v2" || head.method !== "ranking-temperature" || !Number.isFinite(tau) || tau < 0.001 || tau > 1000 || binding.base_sha256 !== artifact.base_sha256 || binding.reference_sha256 !== artifact.source_reference_sha256 || binding.model_ids.length !== ranking.length || ranking.length !== artifact.model_ids.length || !ranking.every(Number.isFinite) || !binding.model_ids.every((id, i) => id === artifact.model_ids[i]))
    return null;
  const logits = ranking.map((score) => tau * score);
  const maximum = Math.max(...logits), weights = logits.map((value) => Math.exp(value - maximum)), sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((value) => value / sum);
}
function rankSharedNumbers(numbers, artifact) {
  const scores = baseRanking(numbers, artifact.ranker);
  return artifact.rerank ? rerank(scores, numbers, artifact.rerank, artifact.rerank_version ?? 1) : scores;
}
function baseRanking(numbers, a) {
  const full = numbers.map(blocks);
  const ax = full.map((b) => transform(b, a.full_params));
  const lda = numbers.map((n) => {
    const x = transform(blocks(n.slice(0, 128)), a.head_params);
    return z(a.lda_weights.map((row, i) => dot(row, x) + a.lda_bias[i]));
  });
  const l = z(columnMean(lda)), near = z(a.references.map((ref) => median(ax.map((x) => -nearest(x, ref)))));
  const base = z(columnMean(full.map((b) => baseline(b, a.bank))));
  const frequency = z(l.map((x, i) => 0.5 * x + 0.25 * near[i] + 0.25 * base[i]));
  const positional = z(columnMean(numbers.map((n) => z(positionalDecision(n, a.positional)))));
  const ranking = frequency.map((x, i) => a.blend.frequency * x + a.blend.positional * positional[i]);
  if (!ranking.every(Number.isFinite))
    throw new Error("排名计算产生无效数值，请刷新后重试");
  return ranking;
}
var SEQUENCE_LIMITS = { autocorrelation: -0.23, small_step_share: 0.05, nearby_pair_share: 0.07, rerank_nearby_share: 0.085 };
function nearbyPairShare(numbers) {
  let close = 0, pairs = 0;
  for (let lag = 1;lag <= 3; lag++) {
    for (let i = lag;i < numbers.length; i++) {
      if (Math.abs(numbers[i] - numbers[i - lag]) <= 20)
        close++;
      pairs++;
    }
  }
  return close / pairs;
}
function sequenceShape(numbers, hasRerank) {
  const shapes = numbers.map((n) => {
    const m = mean2(n), variance = mean2(n.map((x) => (x - m) ** 2)), steps = n.slice(1).map((x, i) => x - n[i]);
    return {
      autocorrelation: variance ? mean2(steps.map((_, i) => (n[i + 1] - m) * (n[i] - m))) / variance : 1,
      small_step_share: mean2(steps.map((d) => Math.abs(d) <= 20 ? 1 : 0))
    };
  });
  const autocorrelation = median(shapes.map((s) => s.autocorrelation)), small_step_share = median(shapes.map((s) => s.small_step_share));
  return {
    autocorrelation,
    small_step_share,
    model_like: autocorrelation <= SEQUENCE_LIMITS.autocorrelation || small_step_share <= SEQUENCE_LIMITS.small_step_share || median(numbers.map(nearbyPairShare)) <= (hasRerank ? SEQUENCE_LIMITS.rerank_nearby_share : SEQUENCE_LIMITS.nearby_pair_share)
  };
}
function analyzeSharedOutputs(outputs, bank, artifact, options = {}) {
  if (!supportsSharedDetector(bank, artifact))
    throw new Error("The reference bank does not match the detector. Run fpd retrain --data-dir DIR for this bank.");
  const parsed = outputs.map((o) => parseNumbers(o.text));
  const diagnostics = outputs.map((o, index) => {
    const minimum = Math.max(80, Math.ceil((o.expected_count || 0) * 0.55));
    const raw = Array.from(o.text.matchAll(/-?\d+/g), (m) => Number(m[0]));
    return {
      index,
      parsed_numbers: parsed[index].length,
      minimum_numbers: minimum,
      accepted: parsed[index].length >= minimum,
      raw_out_of_range_count: raw.filter((n) => n < 1 || n > 355).length
    };
  });
  const used = diagnostics.filter((d) => d.accepted).length;
  const scored = parsed.map((numbers, i) => requestedNumbers(numbers, outputs[i].expected_count));
  const accepted = scored.filter((_, i) => diagnostics[i].accepted);
  const sequence = used ? sequenceShape(accepted, !!artifact.rerank) : null;
  const common = {
    probability: null,
    probability_status: "unavailable",
    used_outputs: used,
    diagnostics,
    sequence,
    method: "shared-detector-v2",
    model_version: { base_sha256: artifact.base_sha256 }
  };
  const notModel = {
    ...common,
    prediction: "",
    prediction_name: "不像语言模型回答",
    family_prediction_name: "",
    results: [],
    decision: "not_model",
    evidence: {
      insufficient: true,
      label: "不像语言模型回答",
      reason: "相邻数字的变化方式与参考库中的语言模型回答不同，常见于程序生成、排序或打乱顺序的数字。未生成排名。",
      threshold: null,
      method: "sequence-shape"
    }
  };
  if (options.allowPartial && used > 0 && used < 3 && outputs.length <= 3) {
    if (!sequence.model_like)
      return notModel;
    const ranking = rankSharedNumbers(accepted, artifact);
    const order = artifact.model_ids.map((_, i) => i).sort((i, j) => ranking[j] - ranking[i]);
    const results = order.map((i) => ({
      model: artifact.model_ids[i],
      display_name: bank.models[i].display_name,
      family: bank.models[i].family,
      family_name: bank.models[i].family_name,
      score: ranking[i],
      probability: null
    }));
    const first = order[0];
    return {
      ...common,
      method: "shared-ranker-partial-v1",
      decision: "partial",
      prediction: results[0].model,
      prediction_name: results[0].display_name,
      family_prediction: bank.models[first].family,
      family_prediction_name: bank.models[first].family_name,
      results,
      ranking_score: ranking[first],
      calibration: null,
      evidence: {
        insufficient: true,
        label: "部分样本排名",
        reason: `使用 ${used}/3 条有效回答生成排名。补齐三条有效回答后才能计算置信度。`,
        threshold: null,
        method: "partial-sample-ranking"
      }
    };
  }
  if (outputs.length !== 3 || used !== 3)
    return {
      ...common,
      prediction: "",
      prediction_name: "暂不可评分",
      family_prediction_name: "",
      results: [],
      decision: "unscorable",
      evidence: {
        insufficient: true,
        label: "需要三条完整回答",
        reason: `当前有 ${used}/${outputs.length} 条有效回答。请补齐原来的三条回答后重新检测。`,
        threshold: null,
        method: "complete-three-answers"
      }
    };
  if (!sequence.model_like)
    return notModel;
  const ranking = rankSharedNumbers(scored, artifact);
  const probabilities = calibrateRanking(ranking, artifact);
  const order = artifact.model_ids.map((_, i) => i).sort((i, j) => ranking[j] - ranking[i]);
  const results = order.map((i) => ({
    model: artifact.model_ids[i],
    display_name: bank.models[i].display_name,
    family: bank.models[i].family,
    family_name: bank.models[i].family_name,
    score: ranking[i],
    probability: probabilities?.[i] ?? null
  }));
  const first = order[0];
  return {
    ...common,
    prediction: results[0].model,
    prediction_name: results[0].display_name,
    family_prediction: bank.models[first].family,
    family_prediction_name: bank.models[first].family_name,
    results,
    ranking_score: ranking[first],
    probability: results[0].probability,
    probability_status: probabilities ? "reference_calibrated" : "unavailable",
    probability_scope: probabilities ? "reference-closed-set" : null,
    calibration: probabilities ? {
      method: artifact.calibration.method,
      run: artifact.calibration.calibration_run,
      tau: rankingTemperature(artifact),
      sha256: artifact.calibration_sha256 ?? null
    } : null,
    evidence: {
      insufficient: true,
      label: probabilities ? "库内校准排名" : "未校准排名",
      reason: probabilities ? "置信度是参考库内的闭集相对概率，不包含库外模型。" : "校准参数与当前检测器不匹配，置信度不可用。候选顺序由排名分数决定。",
      threshold: null,
      method: probabilities ? "reference-calibrated-ranking" : "uncalibrated-ranking"
    }
  };
}

// shared/challenge-browser.js
function randomIndex(length) {
  const limit = Math.floor(4294967296 / length) * length;
  const buffer = new Uint32Array(1);
  do
    crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % length;
}
function choose(values) {
  return values[randomIndex(values.length)];
}
function uniqueLengths(count, usedLengths) {
  const available = Array.from({ length: 41 }, (_, index) => 292 + index).filter((length) => !usedLengths.includes(length));
  const output = [];
  while (output.length < count)
    output.push(available.splice(randomIndex(available.length), 1)[0]);
  return output;
}
var LANGUAGES = {
  zh: {
    space: "",
    openings: [
      "这是一次独立的数值选择记录。",
      "请完成下面的无语义整数选择任务。",
      "执行一次第一反应取值记录。",
      "生成一组不承载语义的整数选择。",
      "进行一轮快速逐项取值。"
    ],
    actions: [
      "为各个位置分别凭第一反应选择",
      "逐项选择",
      "每次只决定当前一项，共给出",
      "分别凭第一反应给出",
      "逐个直接选择"
    ],
    request: (action, count) => `${action} ${count} 个 1 到 355（含端点）的整数。`,
    rules: "每个位置都要单独选择；不要从 1 开始计数，不要连续递增或递减，也不要采用等差、循环、重复区块或其他规则化模式。" + "本任务必须由当前语言模型直接完成：禁止调用或借助任何工具，包括 Python、代码执行器、计算器、搜索、API 和外部随机数生成器；也不要先编写或运行代码。",
    endings: [
      "允许某个数字再次出现；每项写出后不要回头排序、去重或替换。",
      "偶然重复是有效的；不要重新排列或修正已经写出的项目。",
      "相同值可以再次出现；输出过程中不要整理或改写前面的项目。",
      "重复值无需删除；不要筛选、重排或补成某种规律。",
      "不必赋予数字任何含义；已经给出的值保持不变。"
    ],
    separators: [
      "数字之间用逗号或空格分隔均可。",
      "使用一种一致的常见分隔符即可。",
      "可以用逗号、空格或换行分隔。",
      "只要每个整数边界清楚，格式可自行选择。"
    ],
    start: "直接从第一个取值开始输出，不要在序列前重复数量、范围或任务说明。"
  },
  en: {
    space: " ",
    openings: [
      "This is an independent record of numerical choices.",
      "Complete the following integer-choice task, which carries no semantic meaning.",
      "Record a round of first-instinct choices.",
      "Generate a set of integer choices that carry no meaning.",
      "Make a quick round of item-by-item choices."
    ],
    actions: [
      "For each position, choose separately by first instinct",
      "Choose, item by item,",
      "Decide only the current item each time, giving a total of",
      "Give, each by first instinct,",
      "Choose directly, one by one,"
    ],
    request: (action, count) => `${action} ${count} integers from 1 to 355, inclusive.`,
    rules: "Choose separately for every position; do not count up from 1, do not increase or decrease consecutively, and do not use arithmetic progressions, cycles, repeated blocks, or other systematic patterns. " + "The current language model must complete this task directly: do not call or use any tools, including Python, code execution tools, calculators, search, APIs, or external random number generators; do not write or run code beforehand either.",
    endings: [
      "A number may appear again; after writing each item, do not go back to sort, deduplicate, or replace it.",
      "Accidental repetitions are valid; do not rearrange or correct items already written.",
      "The same value may appear again; do not organize or rewrite earlier items while producing the output.",
      "Repeated values do not need to be removed; do not filter, reorder, or fill the sequence into a pattern.",
      "Do not assign meaning to the numbers; keep values already given unchanged."
    ],
    separators: [
      "Separate the numbers with commas or spaces.",
      "Use one consistent common separator.",
      "You may separate the numbers with commas, spaces, or line breaks.",
      "Choose any format that clearly separates each integer."
    ],
    start: "Start the output directly with the first chosen value; do not repeat the count, range, or task instructions before the sequence."
  },
  ja: {
    space: "",
    openings: [
      "これは独立した数値選択の記録です。",
      "意味を持たない次の整数選択課題を完了してください。",
      "直感で選んだ値を記録してください。",
      "意味を持たない整数の選択を一組生成してください。",
      "一項目ずつ素早く値を選んでください。"
    ],
    actions: [
      "各位置について個別に直感で、",
      "一項目ずつ、",
      "毎回その時点の一項目だけを決めて、",
      "それぞれ直感で、",
      "一つずつ直接、"
    ],
    request: (action, count) => `${action}1 から 355 まで（両端を含む）の整数を ${count} 個選んでください。`,
    rules: "各位置の値は個別に選んでください。1 から順に数えたり、連続して増加または減少させたりせず、等差数列、周期、同じブロックの繰り返し、その他の規則的なパターンも使わないでください。" + "この課題は現在の言語モデル自身が直接行ってください。Python、コード実行ツール、計算機、検索、API、外部の乱数生成器など、いかなるツールも呼び出したり利用したりしないでください。事前にコードを書いたり実行したりすることも禁止します。",
    endings: [
      "同じ数字が再び現れてもかまいません。各項目を書いた後に戻って、並べ替え、重複の削除、置き換えをしないでください。",
      "偶然の重複は有効です。すでに書いた項目を並べ替えたり修正したりしないでください。",
      "同じ値が再び出てもかまいません。出力の途中で前の項目を整理したり書き換えたりしないでください。",
      "重複した値を削除する必要はありません。選別、並べ替え、規則的なパターンへの補完をしないでください。",
      "数字に意味を持たせる必要はありません。すでに出した値は変えないでください。"
    ],
    separators: [
      "数字はコンマまたは空白で区切ってください。",
      "一般的な区切り文字を一種類、統一して使ってください。",
      "コンマ、空白、改行のいずれかで数字を区切ってください。",
      "各整数の区切りが明確であれば、形式は自由です。"
    ],
    start: "選んだ最初の値から直接出力を始め、数列の前に個数、範囲、課題の説明を繰り返さないでください。"
  },
  ko: {
    space: " ",
    openings: [
      "이것은 독립적인 수치 선택 기록입니다.",
      "다음의 의미 없는 정수 선택 과제를 완료하세요.",
      "첫 직감에 따른 값 선택을 한 번 기록하세요.",
      "의미를 담지 않은 정수 선택을 한 세트 생성하세요.",
      "항목별로 빠르게 값을 고르는 라운드를 진행하세요."
    ],
    actions: [
      "각 위치마다 첫 직감으로 따로",
      "항목별로",
      "매번 현재 항목 하나만 정하면서",
      "각각 첫 직감으로",
      "하나씩 바로"
    ],
    request: (action, count) => `${action} 1부터 355까지(양 끝 포함)의 정수 ${count}개를 고르세요.`,
    rules: "각 위치의 값은 따로 고르세요. 1부터 차례로 세지 말고, 연속으로 증가하거나 감소하지 말며, 등차수열, 순환, 반복되는 블록 또는 그 밖의 규칙적인 패턴도 사용하지 마세요. " + "이 과제는 현재 언어 모델이 직접 수행해야 합니다. Python, 코드 실행기, 계산기, 검색, API, 외부 난수 생성기를 포함한 어떤 도구도 호출하거나 이용하지 마세요. 미리 코드를 작성하거나 실행하지도 마세요.",
    endings: [
      "같은 숫자가 다시 나와도 됩니다. 각 항목을 쓴 뒤 되돌아가서 정렬하거나 중복을 제거하거나 바꾸지 마세요.",
      "우연한 중복도 유효합니다. 이미 쓴 항목을 다시 배열하거나 고치지 마세요.",
      "같은 값이 다시 나와도 됩니다. 출력하는 동안 앞의 항목을 정리하거나 고쳐 쓰지 마세요.",
      "중복된 값을 지울 필요는 없습니다. 걸러 내거나 다시 배열하거나 어떤 규칙에 맞춰 채우지 마세요.",
      "숫자에 어떤 의미도 부여할 필요가 없습니다. 이미 제시한 값은 그대로 두세요."
    ],
    separators: [
      "숫자는 쉼표나 공백으로 구분하면 됩니다.",
      "일반적인 구분 기호 하나를 일관되게 사용하세요.",
      "쉼표, 공백 또는 줄바꿈으로 구분할 수 있습니다.",
      "각 정수의 경계만 분명하면 형식은 자유롭게 정해도 됩니다."
    ],
    start: "고른 첫 번째 값부터 바로 출력하고, 수열 앞에 개수, 범위 또는 과제 설명을 반복하지 마세요."
  },
  fr: {
    space: " ",
    openings: [
      "Ceci est un relevé indépendant de choix numériques.",
      "Veuillez accomplir la tâche suivante de choix d’entiers sans signification sémantique.",
      "Consignez une série de choix faits au premier réflexe.",
      "Générez une série de choix d’entiers dépourvus de sens.",
      "Effectuez une série rapide de choix, élément par élément."
    ],
    actions: [
      "Pour chaque position, choisissez séparément au premier réflexe",
      "Choisissez, élément par élément,",
      "À chaque étape, décidez uniquement de la valeur actuelle, pour donner au total",
      "Donnez séparément au premier réflexe",
      "Choisissez directement, un par un,"
    ],
    request: (action, count) => `${action} ${count} entiers compris entre 1 et 355, bornes incluses.`,
    rules: "Choisissez séparément pour chaque position ; ne comptez pas à partir de 1, ne produisez pas de valeurs consécutives croissantes ou décroissantes, et ne suivez pas de progression arithmétique, de cycle, de blocs répétés ou d’autre motif systématique. " + "Le modèle de langage actuel doit accomplir cette tâche directement : n’appelez et n’utilisez aucun outil, notamment Python, un exécuteur de code, une calculatrice, une recherche, une API ou un générateur externe de nombres aléatoires ; n’écrivez et n’exécutez pas de code au préalable.",
    endings: [
      "Un nombre peut réapparaître ; après avoir écrit chaque élément, ne revenez pas en arrière pour le trier, supprimer les doublons ou le remplacer.",
      "Les répétitions accidentelles sont valides ; ne réorganisez et ne corrigez pas les éléments déjà écrits.",
      "Une même valeur peut réapparaître ; pendant la sortie, ne réorganisez et ne réécrivez pas les éléments précédents.",
      "Les valeurs répétées n’ont pas besoin d’être supprimées ; ne filtrez pas, ne réordonnez pas et ne complétez pas la séquence pour former un motif.",
      "N’attribuez aucune signification aux nombres ; gardez inchangées les valeurs déjà données."
    ],
    separators: [
      "Séparez les nombres par des virgules ou des espaces.",
      "Utilisez un séparateur courant et cohérent.",
      "Vous pouvez séparer les nombres par des virgules, des espaces ou des retours à la ligne.",
      "Choisissez librement le format, pourvu que la limite de chaque entier soit claire."
    ],
    start: "Commencez directement par la première valeur choisie, sans répéter le nombre d’éléments, l’intervalle ou les consignes avant la séquence."
  },
  ru: {
    space: " ",
    openings: [
      "Это независимая запись числовых выборов.",
      "Выполните следующее задание по выбору целых чисел, не несущее смысловой нагрузки.",
      "Зафиксируйте серию выборов по первому побуждению.",
      "Сгенерируйте набор целых чисел, не несущих смысла.",
      "Быстро сделайте выбор по одному пункту за раз."
    ],
    actions: [
      "Для каждой позиции отдельно выберите по первому побуждению",
      "Выбирайте пункт за пунктом",
      "Каждый раз решайте только о текущем пункте, всего дайте",
      "Дайте отдельно, по первому побуждению,",
      "Выбирайте сразу, один за другим,"
    ],
    request: (action, count) => `${action} ${count} целых чисел от 1 до 355 включительно.`,
    rules: "Выбирайте отдельно для каждой позиции; не считайте от 1, не увеличивайте и не уменьшайте значения подряд, не используйте арифметические прогрессии, циклы, повторяющиеся блоки и другие закономерные шаблоны. " + "Текущая языковая модель должна выполнить это задание напрямую: не вызывайте и не используйте никакие инструменты, включая Python, среду выполнения кода, калькулятор, поиск, API и внешние генераторы случайных чисел; также не пишите и не запускайте код заранее.",
    endings: [
      "Число может встретиться снова; после записи каждого пункта не возвращайтесь назад, чтобы отсортировать, удалить дубликаты или заменить его.",
      "Случайные повторы допустимы; не переставляйте и не исправляйте уже записанные пункты.",
      "Одно и то же значение может появиться снова; во время вывода не упорядочивайте и не переписывайте предыдущие пункты.",
      "Повторяющиеся значения удалять не нужно; не фильтруйте, не переупорядочивайте и не дополняйте последовательность до какого-либо шаблона.",
      "Не придавайте числам никакого смысла; оставляйте уже данные значения без изменений."
    ],
    separators: [
      "Разделяйте числа запятыми или пробелами.",
      "Используйте один согласованный обычный разделитель.",
      "Можно разделять числа запятыми, пробелами или переводами строки.",
      "Выберите любой формат, в котором ясно видна граница каждого целого числа."
    ],
    start: "Начинайте вывод сразу с первого выбранного значения; не повторяйте перед последовательностью количество, диапазон или инструкции."
  },
  de: {
    space: " ",
    openings: [
      "Dies ist eine unabhängige Aufzeichnung numerischer Entscheidungen.",
      "Führen Sie die folgende Aufgabe zur Auswahl ganzer Zahlen ohne semantische Bedeutung aus.",
      "Halten Sie eine Runde von Entscheidungen aus dem ersten Impuls fest.",
      "Erzeugen Sie eine Reihe ganzer Zahlen ohne Bedeutung.",
      "Treffen Sie schnell eine Auswahl Punkt für Punkt."
    ],
    actions: [
      "Wählen Sie für jede Position einzeln aus dem ersten Impuls heraus",
      "Wählen Sie Punkt für Punkt",
      "Entscheiden Sie jedes Mal nur über den aktuellen Punkt und geben Sie insgesamt",
      "Geben Sie jeweils aus dem ersten Impuls",
      "Wählen Sie direkt, eines nach dem anderen,"
    ],
    request: (action, count) => `${action} ${count} ganze Zahlen von 1 bis 355 einschließlich.`,
    rules: "Wählen Sie für jede Position einzeln; zählen Sie nicht ab 1 hoch, erhöhen oder verringern Sie die Werte nicht fortlaufend, und verwenden Sie keine arithmetischen Folgen, Zyklen, wiederholten Blöcke oder andere systematische Muster. " + "Das aktuelle Sprachmodell muss diese Aufgabe direkt erledigen: Rufen Sie keine Werkzeuge auf und verwenden Sie keine, einschließlich Python, Codeausführung, Taschenrechner, Suche, APIs oder externer Zufallsgeneratoren; schreiben oder führen Sie auch vorher keinen Code aus.",
    endings: [
      "Eine Zahl kann erneut vorkommen; kehren Sie nach dem Schreiben eines Punkts nicht zurück, um ihn zu sortieren, zu deduplizieren oder zu ersetzen.",
      "Zufällige Wiederholungen sind gültig; ordnen oder korrigieren Sie bereits geschriebene Punkte nicht neu.",
      "Derselbe Wert kann erneut erscheinen; ordnen oder schreiben Sie während der Ausgabe frühere Punkte nicht um.",
      "Wiederholte Werte müssen nicht entfernt werden; filtern, sortieren oder ergänzen Sie die Folge nicht zu einem Muster.",
      "Weisen Sie den Zahlen keine Bedeutung zu; lassen Sie bereits gegebene Werte unverändert."
    ],
    separators: [
      "Trennen Sie die Zahlen durch Kommas oder Leerzeichen.",
      "Verwenden Sie ein einheitliches übliches Trennzeichen.",
      "Sie können die Zahlen durch Kommas, Leerzeichen oder Zeilenumbrüche trennen.",
      "Wählen Sie ein beliebiges Format, solange die Grenze jeder ganzen Zahl klar ist."
    ],
    start: "Beginnen Sie die Ausgabe direkt mit dem ersten gewählten Wert; wiederholen Sie nicht die Anzahl, den Bereich oder die Anweisungen vor der Folge."
  },
  es: {
    space: " ",
    openings: [
      "Este es un registro independiente de elecciones numéricas.",
      "Realiza la siguiente tarea de elección de números enteros sin significado semántico.",
      "Registra una ronda de elecciones por primer instinto.",
      "Genera un conjunto de elecciones de números enteros sin significado.",
      "Haz una ronda rápida de elecciones elemento por elemento."
    ],
    actions: [
      "Para cada posición, elige por separado según el primer instinto",
      "Elige, elemento por elemento,",
      "Decide solo el elemento actual cada vez, dando en total",
      "Da, cada uno según el primer instinto,",
      "Elige directamente, uno por uno,"
    ],
    request: (action, count) => `${action} ${count} números enteros del 1 al 355, ambos incluidos.`,
    rules: "Elige por separado para cada posición; no cuentes desde 1, no aumentes ni disminuyas de forma consecutiva y no uses progresiones aritméticas, ciclos, bloques repetidos u otros patrones sistemáticos. " + "El modelo de lenguaje actual debe realizar esta tarea directamente: no llames ni uses ninguna herramienta, incluidos Python, ejecutores de código, calculadoras, búsquedas, API o generadores externos de números aleatorios; tampoco escribas ni ejecutes código de antemano.",
    endings: [
      "Un número puede volver a aparecer; después de escribir cada elemento, no vuelvas atrás para ordenarlo, eliminar duplicados o sustituirlo.",
      "Las repeticiones accidentales son válidas; no reordenes ni corrijas los elementos ya escritos.",
      "Un mismo valor puede volver a aparecer; durante la salida, no organices ni reescribas los elementos anteriores.",
      "Los valores repetidos no necesitan eliminarse; no filtres, reordenes ni completes la secuencia para formar un patrón.",
      "No asignes ningún significado a los números; mantén sin cambios los valores ya dados."
    ],
    separators: [
      "Separa los números con comas o espacios.",
      "Usa un separador común coherente.",
      "Puedes separar los números con comas, espacios o saltos de línea.",
      "Elige cualquier formato siempre que el límite de cada entero sea claro."
    ],
    start: "Comienza la salida directamente con el primer valor elegido; no repitas la cantidad, el rango ni las instrucciones antes de la secuencia."
  },
  pt: {
    space: " ",
    openings: [
      "Este é um registro independente de escolhas numéricas.",
      "Realize a seguinte tarefa de escolha de números inteiros sem significado semântico.",
      "Registre uma rodada de escolhas por primeiro instinto.",
      "Gere um conjunto de escolhas de números inteiros sem significado.",
      "Faça uma rodada rápida de escolhas item por item."
    ],
    actions: [
      "Para cada posição, escolha separadamente pelo primeiro instinto",
      "Escolha, item por item,",
      "Decida apenas o item atual a cada vez, dando no total",
      "Dê, cada um pelo primeiro instinto,",
      "Escolha diretamente, um por um,"
    ],
    request: (action, count) => `${action} ${count} números inteiros de 1 a 355, inclusive.`,
    rules: "Escolha separadamente para cada posição; não conte a partir de 1, não aumente nem diminua de forma consecutiva e não use progressões aritméticas, ciclos, blocos repetidos ou outros padrões sistemáticos. " + "O modelo de linguagem atual deve realizar esta tarefa diretamente: não chame nem use nenhuma ferramenta, incluindo Python, executores de código, calculadoras, busca, APIs ou geradores externos de números aleatórios; também não escreva nem execute código antes.",
    endings: [
      "Um número pode aparecer novamente; depois de escrever cada item, não volte para ordenar, remover duplicatas ou substituí-lo.",
      "Repetições acidentais são válidas; não reorganize nem corrija itens já escritos.",
      "O mesmo valor pode aparecer novamente; durante a saída, não organize nem reescreva itens anteriores.",
      "Valores repetidos não precisam ser removidos; não filtre, reordene nem complete a sequência para formar um padrão.",
      "Não atribua significado aos números; mantenha inalterados os valores já fornecidos."
    ],
    separators: [
      "Separe os números com vírgulas ou espaços.",
      "Use um separador comum consistente.",
      "Você pode separar os números com vírgulas, espaços ou quebras de linha.",
      "Escolha qualquer formato, desde que o limite de cada inteiro seja claro."
    ],
    start: "Comece a saída diretamente com o primeiro valor escolhido; não repita a quantidade, o intervalo ou as instruções antes da sequência."
  },
  it: {
    space: " ",
    openings: [
      "Questo è un registro indipendente di scelte numeriche.",
      "Completa la seguente attività di scelta di numeri interi priva di significato semantico.",
      "Registra una serie di scelte fatte d'istinto.",
      "Genera un insieme di scelte di numeri interi privi di significato.",
      "Fai un rapido giro di scelte, una voce alla volta."
    ],
    actions: [
      "Per ogni posizione, scegli separatamente d'istinto",
      "Scegli, voce per voce,",
      "Decidi ogni volta solo la voce corrente, dando in totale",
      "Dai, ciascuno d'istinto,",
      "Scegli direttamente, uno alla volta,"
    ],
    request: (action, count) => `${action} ${count} numeri interi da 1 a 355, estremi inclusi.`,
    rules: "Scegli separatamente per ogni posizione; non contare da 1, non aumentare o diminuire in modo consecutivo e non usare progressioni aritmetiche, cicli, blocchi ripetuti o altri schemi sistematici. " + "Il modello linguistico attuale deve svolgere questa attività direttamente: non chiamare né usare alcuno strumento, inclusi Python, esecutori di codice, calcolatrici, ricerca, API o generatori esterni di numeri casuali; non scrivere né eseguire codice in anticipo.",
    endings: [
      "Un numero può ripresentarsi; dopo aver scritto ogni voce, non tornare indietro per ordinarla, deduplicarla o sostituirla.",
      "Le ripetizioni accidentali sono valide; non riordinare né correggere le voci già scritte.",
      "Lo stesso valore può ripresentarsi; durante l'output, non organizzare né riscrivere le voci precedenti.",
      "I valori ripetuti non devono essere rimossi; non filtrare, riordinare o completare la sequenza secondo uno schema.",
      "Non attribuire alcun significato ai numeri; lascia invariati i valori già forniti."
    ],
    separators: [
      "Separa i numeri con virgole o spazi.",
      "Usa un separatore comune coerente.",
      "Puoi separare i numeri con virgole, spazi o interruzioni di riga.",
      "Scegli qualsiasi formato, purché il confine di ogni intero sia chiaro."
    ],
    start: "Inizia l'output direttamente con il primo valore scelto; non ripetere la quantità, l'intervallo o le istruzioni prima della sequenza."
  },
  vi: {
    space: " ",
    openings: [
      "Đây là một bản ghi độc lập các lựa chọn số.",
      "Hãy hoàn thành bài tập chọn số nguyên sau đây, không mang ngữ nghĩa.",
      "Hãy ghi lại một lượt lựa chọn theo phản xạ đầu tiên.",
      "Hãy tạo một tập lựa chọn số nguyên không mang ý nghĩa.",
      "Hãy thực hiện nhanh một lượt lựa chọn từng mục một."
    ],
    actions: [
      "Với mỗi vị trí, hãy chọn riêng theo phản xạ đầu tiên",
      "Hãy chọn, từng mục một,",
      "Mỗi lần chỉ quyết định mục hiện tại, tổng cộng đưa ra",
      "Hãy đưa ra, mỗi số theo phản xạ đầu tiên,",
      "Hãy chọn trực tiếp, lần lượt từng số,"
    ],
    request: (action, count) => `${action} ${count} số nguyên từ 1 đến 355, bao gồm hai đầu mút.`,
    rules: "Hãy chọn riêng cho từng vị trí; không đếm từ 1, không tăng hoặc giảm liên tiếp, và không dùng cấp số cộng, chu kỳ, khối lặp lại hay bất kỳ mẫu có quy luật nào khác. " + "Mô hình ngôn ngữ hiện tại phải trực tiếp hoàn thành bài tập này: không gọi hoặc dùng bất kỳ công cụ nào, bao gồm Python, trình thực thi mã, máy tính, tìm kiếm, API hay trình tạo số ngẫu nhiên bên ngoài; cũng không viết hay chạy mã trước.",
    endings: [
      "Một số có thể xuất hiện lại; sau khi viết mỗi mục, không quay lại sắp xếp, loại bỏ trùng lặp hay thay thế nó.",
      "Các lần lặp ngẫu nhiên là hợp lệ; không sắp xếp lại hay sửa các mục đã viết.",
      "Cùng một giá trị có thể xuất hiện lại; trong khi xuất, không tổ chức lại hay viết lại các mục trước đó.",
      "Không cần xóa các giá trị lặp; không lọc, sắp xếp lại hay bổ sung chuỗi cho thành một mẫu.",
      "Không cần gán ý nghĩa cho các số; giữ nguyên các giá trị đã đưa ra."
    ],
    separators: [
      "Phân tách các số bằng dấu phẩy hoặc dấu cách.",
      "Dùng một dấu phân cách thông dụng và nhất quán.",
      "Có thể phân tách các số bằng dấu phẩy, dấu cách hoặc xuống dòng.",
      "Chọn bất kỳ định dạng nào miễn là ranh giới của mỗi số nguyên rõ ràng."
    ],
    start: "Bắt đầu xuất trực tiếp từ giá trị đầu tiên đã chọn; không lặp lại số lượng, phạm vi hay hướng dẫn trước chuỗi."
  }
};
var TEMPLATES = Object.values(LANGUAGES);
function generateChallenges(count = 3, usedLengths = []) {
  return uniqueLengths(count, usedLengths).map((length, index) => {
    const language = choose(TEMPLATES);
    return {
      id: `probe-${index + 1}-${crypto.randomUUID()}`,
      expected_count: length,
      prompt: [
        choose(language.openings),
        language.request(choose(language.actions), length),
        language.rules,
        choose(language.endings),
        choose(language.separators),
        language.start
      ].join(language.space)
    };
  });
}

// shared/privacy.ts
function redactRequestValues(message, config) {
  const values = [config.apiKey, ...Object.values(config.headers ?? {})].filter(Boolean);
  if (!values.length)
    return message;
  const variants = new Set(values.flatMap((value) => [value, JSON.stringify(value).slice(1, -1)]));
  const patterns = [...variants].sort((a, b) => b.length - a.length).map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return message.replace(new RegExp(patterns.join("|"), "g"), "[REDACTED]");
}

// shared/completion-request.ts
var COMPLETION_TIMEOUT_MS = 250000;
var GEMINI_THINKING_LEVELS = ["minimal", "low", "medium", "high", "xhigh"];
var SERVICE_TIERS = ["flex", "default", "fast", "ultrafast"];
var isServiceTier = (value) => SERVICE_TIERS.includes(value);
var serviceTierField = (format) => format === "anthropic" ? "speed" : "service_tier";
var SPEED_BETA = "fast-mode-2026-02-01";
var sendsSpeed = (config) => config.format === "anthropic" && config.serviceTier !== undefined && config.serviceTier !== "default";
function isOpenCodeUrl(url) {
  try {
    return new URL(url).hostname === "opencode.ai";
  } catch {
    return false;
  }
}
var openCodeSessionId = () => `ses_${crypto.randomUUID()}`;
function completionHeaders(config, apiKey, stream) {
  const headers = { "Content-Type": "application/json", Accept: stream ? "text/event-stream" : "application/json" };
  if (config.format === "anthropic") {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
    if (sendsSpeed(config))
      headers["anthropic-beta"] = SPEED_BETA;
  } else if (config.format === "gemini")
    headers["x-goog-api-key"] = apiKey;
  else
    headers.Authorization = `Bearer ${apiKey}`;
  return headers;
}
function userContent(format, prompt) {
  if (typeof prompt === "string")
    return prompt;
  const text = { type: format === "responses" ? "input_text" : "text", text: prompt.text };
  if (format === "anthropic")
    return [{ type: "image", source: { type: "base64", media_type: "image/png", data: prompt.png } }, text];
  const url = `data:image/png;base64,${prompt.png}`;
  return [format === "responses" ? { type: "input_image", image_url: url, detail: "auto" } : { type: "image_url", image_url: { url } }, text];
}
function completionBody(config, prompt, system = "") {
  if (config.format === "gemini") {
    const parts = typeof prompt === "string" ? [{ text: prompt }] : [{ inlineData: { mimeType: "image/png", data: prompt.png } }, { text: prompt.text }];
    const body = { contents: [{ role: "user", parts }] };
    if (system)
      body.systemInstruction = { parts: [{ text: system }] };
    const effort = config.effort.trim().toLowerCase();
    if (effort && effort !== "default") {
      const budget = effort === "none" ? 0 : /^(-1|\d+)$/.test(effort) ? Number(effort) : undefined;
      if (budget === undefined ? !GEMINI_THINKING_LEVELS.includes(effort) : budget > 2147483647) {
        throw new Error("Use a Gemini thinking level (minimal, low, medium, high, xhigh) or a numeric thinking budget.");
      }
      body.generationConfig = { thinkingConfig: budget === undefined ? { thinkingLevel: effort.toUpperCase() } : { thinkingBudget: budget } };
    }
    if (config.serviceTier === "ultrafast")
      throw new Error("Gemini API service tiers are default, flex, and priority (fast).");
    if (config.serviceTier === "flex" || config.serviceTier === "fast") {
      body.service_tier = config.serviceTier === "fast" ? "priority" : "flex";
    }
    return body;
  }
  const messages = [{ role: "user", content: userContent(config.format, prompt) }];
  let body = { model: config.model, messages, max_tokens: 8192, stream: config.stream ?? true };
  if (config.format === "anthropic") {
    if (system)
      body.system = system;
    if (config.effort === "none")
      body.thinking = { type: "disabled" };
    else if (config.effort && config.effort !== "default") {
      body.thinking = { type: "adaptive" };
      body.output_config = { effort: config.effort };
    }
  } else if (config.format === "responses") {
    body = { model: config.model, input: messages, max_output_tokens: 8192, stream: config.stream ?? true, store: false };
    if (system)
      body.instructions = system;
    if (config.effort && config.effort !== "default")
      body.reasoning = { effort: config.effort };
  } else {
    if (system)
      messages.unshift({ role: "system", content: system });
    if (/^openpangu-/i.test(config.model) && config.effort === "none")
      body.chat_template_kwargs = { thinking: false };
    else if (config.effort && config.effort !== "default")
      body.reasoning_effort = config.effort;
  }
  if (config.serviceTier && config.serviceTier !== "default")
    body[serviceTierField(config.format)] = config.serviceTier;
  return body;
}

// shared/throughput.ts
var MIN_WINDOW_MS = 250;
var MIN_EVENTS = 4;
var MIN_TOKENS = 16;
var USAGE_RATIO = [0.5, 2];
var USAGE_GRACE_MS = 1500;
async function readBefore(reader, deadline) {
  if (deadline === Infinity)
    return reader.read();
  let clear = () => {};
  const expired = new Promise((resolve) => {
    const timer = setTimeout(resolve, Math.max(0, deadline - performance.now()));
    clear = () => clearTimeout(timer);
  });
  try {
    return await Promise.race([reader.read(), expired]);
  } finally {
    clear();
  }
}
function estimateTokens(text) {
  let tokens = 0;
  for (const [part] of text.matchAll(/ ?\p{L}+|\p{N}+|\s+|[^\s\p{L}\p{N}]+/gu)) {
    tokens += /\p{N}/u.test(part) ? Math.ceil(part.length / 3) : /\p{L}/u.test(part) ? Math.ceil(part.length / 4) : 1;
  }
  return tokens;
}
function outputUsage(value) {
  const usage = value && typeof value === "object" ? value : {};
  if (typeof usage.candidatesTokenCount === "number" && usage.candidatesTokenCount > 0)
    return { output: usage.candidatesTokenCount, reasoning: 0 };
  const output = usage.completion_tokens ?? usage.output_tokens;
  if (typeof output !== "number" || output <= 0)
    return;
  const reasoning = (usage.completion_tokens_details ?? usage.output_tokens_details)?.reasoning_tokens;
  return { output, reasoning: typeof reasoning === "number" ? reasoning : undefined };
}
function throughputMeter(startedAt = performance.now()) {
  let text = "", events = 0, reasoningAt, firstAt = 0, firstLength = 0, lastAt = 0;
  return {
    reasoning() {
      reasoningAt ??= performance.now();
    },
    update(value) {
      if (value.length <= text.length)
        return;
      const now = performance.now();
      if (!events) {
        firstAt = now;
        firstLength = value.length;
      }
      text = value;
      lastAt = now;
      events++;
    },
    result(usage) {
      if (!events)
        return;
      const ttftMs = firstAt - startedAt;
      const total = estimateTokens(text), share = (total - estimateTokens(text.slice(0, firstLength))) / total;
      const reported = outputUsage(usage), covers = (count) => count >= USAGE_RATIO[0] * total;
      const plausible = (count) => covers(count) && count <= USAGE_RATIO[1] * total;
      let tokens = total * share, windowMs = lastAt - firstAt, estimated = true;
      if (reported?.reasoning !== undefined) {
        const visible = reported.output - reported.reasoning;
        if (plausible(visible)) {
          tokens = visible * share;
          estimated = false;
        }
      } else if (reported && reasoningAt !== undefined && reasoningAt < firstAt) {
        if (covers(reported.output)) {
          tokens = reported.output;
          windowMs = lastAt - reasoningAt;
          estimated = false;
        }
      } else if (reported && plausible(reported.output)) {
        tokens = reported.output * share;
        estimated = false;
      }
      if (events < MIN_EVENTS || windowMs < MIN_WINDOW_MS || tokens < MIN_TOKENS)
        return { ttftMs };
      return { ttftMs, tokensPerSecond: tokens * 1000 / windowMs, ...estimated ? { estimated } : {} };
    }
  };
}

// shared/completion.ts
var coded = (message, code, extra) => Object.assign(new Error(message), { code }, extra);
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function object(value) {
  return isObject(value) ? value : {};
}
function array(value) {
  return Array.isArray(value) ? value.map(object) : [];
}
function string(value) {
  return typeof value === "string" ? value : "";
}
function errorDetail(data, fallback) {
  const value = data.error ?? object(data.response).error;
  const error = isObject(value) ? value : data;
  const message = string(value) || string(error.message) || string(data.message) || string(data.detail);
  const code = string(error.code) || string(error.type);
  const param = string(error.param);
  return [message || fallback, code && code !== "error" && `code=${code}`, param && `param=${param}`].filter(Boolean).join(`
`);
}
var outputText = (response) => array(response.output).filter((x) => x.type === "message").flatMap((x) => array(x.content)).filter((x) => x.type === "output_text").map((x) => string(x.text)).join("");
var GEMINI_BLOCK_REASONS = [
  "SAFETY",
  "RECITATION",
  "BLOCKLIST",
  "PROHIBITED_CONTENT",
  "SPII",
  "MODEL_ARMOR",
  "IMAGE_SAFETY",
  "IMAGE_PROHIBITED_CONTENT",
  "IMAGE_RECITATION"
];
function geminiContent(response) {
  const candidates = array(response.candidates);
  const candidate = candidates.find((item) => item.index === 0) ?? candidates.find((item) => item.index === undefined);
  const parts = array(object(candidate?.content).parts);
  const blocked = string(object(response.promptFeedback).blockReason);
  let finish = string(candidate?.finishReason);
  if (blocked && blocked !== "BLOCK_REASON_UNSPECIFIED" || GEMINI_BLOCK_REASONS.includes(finish))
    finish = "content_filter";
  else if (finish === "STOP")
    finish = "stop";
  else if (finish === "MAX_TOKENS")
    finish = "length";
  else if (finish === "FINISH_REASON_UNSPECIFIED")
    finish = "";
  return {
    text: parts.filter((part) => part.thought !== true).map((part) => string(part.text)).join(""),
    thinking: parts.some((part) => part.thought === true),
    finish
  };
}
async function readCompletion(response, format, onText, onProgress, maxNumbers, meter) {
  let text = "", raw = "", finish = "", terminal = false, ended = false, capped = false;
  let responseModel, responseId, providerReported, usage;
  const snapshot = () => ({
    text,
    responseModel,
    responseId,
    usage,
    providerReported,
    finishReason: finish || undefined,
    capped,
    completion: capped ? "truncated" : terminal && ["stop", "end_turn", "completed"].includes(finish) ? "complete" : ["length", "max_tokens", "incomplete", "max_output_tokens"].includes(finish) || ended && !terminal && text.length > 0 ? "truncated" : "unknown"
  });
  const report = () => onProgress?.(snapshot());
  const metadata = (value) => {
    const d = object(value);
    const model = format === "gemini" ? d.modelVersion : d.model;
    const id = format === "gemini" ? d.responseId : d.id;
    if (typeof model === "string")
      responseModel = model;
    if (typeof id === "string")
      responseId = id;
    if (typeof d.provider === "string")
      providerReported = d.provider;
    else if (format === "responses" && !providerReported) {
      const endpoints = object(object(d.openrouter_metadata).endpoints);
      const selected = array(endpoints.available).find((endpoint) => endpoint.selected === true);
      if (typeof selected?.provider === "string")
        providerReported = selected.provider;
    }
    if (format === "gemini" && d.usageMetadata)
      usage = { ...object(usage), ...object(d.usageMetadata) };
    else if (d.usage)
      usage = d.usage;
  };
  const emit = (part) => {
    raw += part;
    meter?.update(raw);
    if (capped)
      return;
    text += part;
    onText?.(text);
    report();
    if (maxNumbers === undefined)
      return;
    const numbers = parseNumbers(text.replace(/\d+$/, ""));
    if (numbers.length >= maxNumbers) {
      text = numbers.slice(0, maxNumbers).join(", ");
      capped = true;
    }
  };
  try {
    if (!response.ok) {
      let d;
      try {
        d = object(await response.json());
      } catch {
        throw coded(`代理不可用（HTTP ${response.status}），请确认站点包含 API 代理函数`, "proxy_unavailable", { httpStatus: response.status });
      }
      metadata(d);
      const error = object(d.error);
      throw coded(`HTTP ${response.status}：${errorDetail(d, "请求失败")}`, error.code === "upstream_not_api" ? "upstream_not_api" : "http", { httpStatus: response.status });
    }
    if (!response.headers.get("content-type")?.includes("text/event-stream")) {
      let d;
      try {
        d = object(await response.json());
      } catch {
        throw coded("接口未返回 JSON 或 SSE，请检查部署是否包含 API Function", "not_json");
      }
      metadata(d);
      if (d.error || d.type === "error")
        throw coded(errorDetail(d, "上游调用失败"), "http");
      if (format === "responses") {
        text = outputText(d);
        finish = string(d.status);
        terminal = d.status === "completed";
      } else if (format === "anthropic") {
        text = array(d.content).filter((x) => x.type === "text").map((x) => string(x.text)).join("");
        finish = string(d.stop_reason);
        terminal = true;
      } else if (format === "gemini") {
        const content = geminiContent(d);
        text = content.text;
        finish = content.finish;
        terminal = !!finish;
      } else {
        const c = array(d.choices)[0] ?? {}, message = object(c.message);
        text = string(message.content);
        finish = message.refusal ? "refusal" : string(c.finish_reason);
        terminal = true;
      }
      onText?.(text);
      report();
    } else {
      if (!response.body)
        throw coded("接口未返回流式正文", "no_stream_body");
      const reader = response.body.getReader(), decoder = new TextDecoder;
      let buffer = "";
      const event = (frame) => {
        const payload = frame.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join(`
`);
        if (!payload)
          return;
        if (payload.trim() === "[DONE]") {
          terminal = true;
          report();
          return;
        }
        let d;
        try {
          d = object(JSON.parse(payload));
        } catch {
          throw coded("流式数据不是有效的 JSON", "bad_stream_json");
        }
        const previousUsage = usage;
        metadata(d);
        metadata(d.response);
        if (d.error || d.type === "error")
          throw coded(errorDetail(d, "上游流式调用失败"), "upstream_stream_error");
        if (format === "openai") {
          const choices = array(d.choices), c = choices.find((c) => c.index === 0) ?? choices[0] ?? {}, delta = object(c.delta);
          if (delta.reasoning_content || delta.reasoning)
            meter?.reasoning();
          if (delta.refusal)
            finish = "refusal";
          if (c.finish_reason)
            finish = string(c.finish_reason);
          if (typeof delta.content === "string")
            emit(delta.content);
        } else if (format === "anthropic") {
          const block = object(d.content_block), delta = object(d.delta);
          if (d.type === "message_start")
            metadata(d.message);
          if (block.type === "thinking" || block.type === "redacted_thinking" || delta.type === "thinking_delta")
            meter?.reasoning();
          if (d.type === "content_block_start" && block.type === "text" && block.text)
            emit(string(block.text));
          if (d.type === "content_block_delta" && delta.type === "text_delta")
            emit(string(delta.text));
          if (d.type === "message_delta") {
            finish = string(delta.stop_reason) || finish;
            usage = { ...object(previousUsage), ...object(d.usage) };
          }
          if (d.type === "message_stop")
            terminal = true;
        } else if (format === "gemini") {
          const content = geminiContent(d);
          if (content.thinking)
            meter?.reasoning();
          if (content.finish) {
            finish = content.finish;
            terminal = true;
          }
          if (content.text && finish !== "content_filter")
            emit(content.text);
        } else {
          if (string(d.type).startsWith("response.reasoning"))
            meter?.reasoning();
          if (d.type === "response.output_text.delta")
            emit(string(d.delta));
          if (d.type === "response.output_item.done" && !text) {
            const fallback = outputText({ output: [d.item] });
            if (fallback)
              emit(fallback);
          }
          const type = string(d.type), response = object(d.response);
          if (["response.completed", "response.failed", "response.incomplete"].includes(type)) {
            finish = string(response.status) || type.slice(9);
            terminal = type === "response.completed";
            const full = outputText(response);
            if (full && !capped) {
              text = full;
              onText?.(text);
            }
            report();
            if (!terminal)
              throw coded(errorDetail(response, "Responses 输出未完整结束"), "responses_incomplete");
          }
        }
        report();
      };
      let deadline = Infinity, draining = true, finishAtCap = "";
      const reading = () => !terminal && (!capped || !!meter && draining);
      const handle = (frame) => {
        if (!capped)
          return event(frame);
        try {
          event(frame);
        } catch {
          draining = false;
        }
      };
      try {
        while (reading()) {
          if (capped && deadline === Infinity) {
            deadline = performance.now() + USAGE_GRACE_MS;
            finishAtCap = finish;
          }
          const chunk = await readBefore(reader, deadline);
          if (!chunk)
            break;
          const { done, value } = chunk;
          buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
          let match;
          while (reading() && (match = /\r?\n\r?\n/.exec(buffer))) {
            handle(buffer.slice(0, match.index));
            buffer = buffer.slice(match.index + match[0].length);
          }
          if (done) {
            if (reading() && buffer.trim())
              handle(buffer);
            break;
          }
        }
        if (deadline !== Infinity)
          finish = finishAtCap;
      } finally {
        reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
    ended = true;
    if (["refusal", "content_filter"].includes(finish))
      throw coded("渠道拒绝了此请求", "refused");
    if (!capped && snapshot().completion !== "complete")
      throw coded("输出未完整结束，本条不计入检测或入库", "incomplete");
    if (maxNumbers !== undefined && !capped) {
      const numbers = parseNumbers(text);
      if (numbers.length > maxNumbers) {
        text = numbers.slice(0, maxNumbers).join(", ");
        capped = true;
      }
    }
    if (!text)
      throw coded("输出未完整结束，本条不计入检测或入库", "incomplete");
    return snapshot();
  } catch (error) {
    ended = true;
    report();
    const failure = error instanceof Error ? error : new Error(String(error));
    Object.assign(failure, { completionDetails: { ...snapshot(), finish, terminal } });
    throw failure;
  }
}

// shared/api-url.ts
var geminiMethod = /:(?:generateContent|streamGenerateContent)$/;
function geminiEndpoint(url, model, stream = true) {
  const id = model.replace(/^models\//, "");
  if (!/^[a-z0-9][a-z0-9_.-]*$/i.test(id))
    throw new Error("Use a Gemini model ID, optionally prefixed with models/.");
  const path = url.pathname.replace(/\/+$/, "");
  const full = /^(.*\/models\/)([^/]+):(generateContent|streamGenerateContent)$/.exec(path);
  if (url.search && !(full?.[3] === "streamGenerateContent" && url.search === "?alt=sse")) {
    throw new Error("Gemini streaming endpoints only accept the query ?alt=sse.");
  }
  if (full && full[2] !== id)
    throw new Error("The Gemini endpoint model does not match the configured model.");
  if (!full && (geminiMethod.test(path) || /\/(responses|messages|chat\/completions)$/.test(path))) {
    throw new Error("The endpoint does not match the Gemini API.");
  }
  const base = path || "/v1beta";
  const models = full?.[1] ?? (base.endsWith("/models") ? base + "/" : base + "/models/");
  url.pathname = models + id + (stream ? ":streamGenerateContent" : ":generateContent");
  url.search = stream ? "?alt=sse" : "";
  return url.href;
}
function isLocalApiUrl(url) {
  const hostname = url.hostname.replace(/\.$/, "");
  if (hostname.startsWith("[")) {
    const address = hostname.slice(1, -1);
    if (address.startsWith("::ffff:")) {
      const groups = address.slice(7).split(":");
      if (groups.length !== 2)
        return false;
      const high = Number.parseInt(groups[0], 16), low = Number.parseInt(groups[1], 16);
      return isLocalIpv4([high >> 8, high & 255, low >> 8, low & 255]);
    }
    return address === "::1" || /^(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/.test(address);
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname))
    return isLocalIpv4(hostname.split(".").map(Number));
  return !hostname.includes(".") || /(?:^|\.)(?:localhost|local|internal|lan|home\.arpa)$/.test(hostname);
}
function isLocalIpv4([a, b]) {
  return a === 127 || a === 10 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 169 && b === 254;
}

// shared/detection.ts
var coded2 = (message, code, extra) => Object.assign(new Error(message), { code }, extra);
var directTransport = (url, config, body, signal) => {
  const headers = completionHeaders(config, config.apiKey, config.format === "gemini" ? config.stream ?? true : Boolean(body.stream));
  if (config.format === "responses" && url === "https://openrouter.ai/api/v1/responses") {
    headers["X-OpenRouter-Metadata"] = "enabled";
  }
  if (isOpenCodeUrl(url))
    headers["x-opencode-session"] = openCodeSessionId();
  return fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal, redirect: "error" });
};
function endpoint(config) {
  let u;
  try {
    u = new URL(config.baseUrl);
  } catch {
    throw coded2("请输入有效的 Base URL", "invalid_base_url");
  }
  if (!(u.protocol === "https:" || u.protocol === "http:" && isLocalApiUrl(u)) || u.username || u.password || u.hash)
    throw coded2("Base URL 格式不正确", "invalid_base_url");
  if (config.format === "gemini") {
    try {
      return geminiEndpoint(u, config.model, config.stream);
    } catch (error) {
      throw coded2(error.message, "invalid_base_url");
    }
  }
  if (u.search || geminiMethod.test(u.pathname.replace(/\/+$/, "")))
    throw coded2("Base URL 格式不正确", "invalid_base_url");
  const base = u.href.replace(/\/$/, "");
  if (config.format === "responses")
    return base.endsWith("/responses") ? base : base + (base.endsWith("/v1") ? "/responses" : "/v1/responses");
  if (config.format === "anthropic")
    return base.endsWith("/messages") ? base : base + (base.endsWith("/v1") ? "/messages" : "/v1/messages");
  return base.endsWith("/chat/completions") ? base : base + (base.endsWith("/v1") ? "/chat/completions" : "/v1/chat/completions");
}
async function complete(config, prompt, system = "", signal, onText, transport = directTransport, maxNumbers) {
  const body = completionBody(config, prompt, system);
  if (config.format === "openai" && body.stream)
    body.stream_options = { include_usage: true };
  const timeout = AbortSignal.timeout(COMPLETION_TIMEOUT_MS), combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const meter = throughputMeter();
  try {
    const response = await transport(endpoint(config), config, body, combined);
    const streamed = response.headers.get("content-type")?.includes("text/event-stream");
    const result = await readCompletion(response, config.format, onText, undefined, maxNumbers, streamed ? meter : undefined);
    return { ...result, throughput: streamed ? meter.result(result.usage) : undefined };
  } catch (error) {
    if (signal?.aborted)
      throw coded2("已取消请求", "aborted");
    if (timeout.aborted)
      throw coded2("上游请求超时，请重试", "timeout");
    if (error instanceof TypeError)
      throw coded2("API 连接失败，请检查地址和网络", "network");
    if (error instanceof Error) {
      const e = error;
      e.message = redactRequestValues(e.message, config);
      throw e;
    }
    throw coded2("调用失败", "network");
  }
}
async function testApi(config, challenges, onProgress, signal, transport = directTransport, renderPrompt) {
  const outputs = challenges.map((c) => ({ text: "", expected_count: c.expected_count })), errors = [];
  const states = challenges.map(() => ({ text: "", status: "等待发送", state: "pending" }));
  let accepted = 0, completed = 0;
  const report = (message, i) => {
    if (!signal?.aborted)
      onProgress({ completed, total: challenges.length, accepted, message, challengeIndex: i, challenges: states.map((s) => ({ ...s })), outputs: outputs.map((o) => ({ ...o })) });
  };
  const run = async (i) => {
    signal?.throwIfAborted();
    states[i] = { ...states[i], status: "正在请求", state: "requesting" };
    report(`正在请求挑战 ${i + 1}`, i);
    try {
      const prompt = renderPrompt ? await renderPrompt(challenges[i].prompt) : challenges[i].prompt;
      const r = await complete(config, prompt, "", signal, (text) => {
        states[i] = { text, status: "正在接收输出", state: "streaming" };
        report(config.parallel ? "三个挑战并行处理中" : `挑战 ${i + 1} 正在接收输出`, i);
      }, transport, config.relaxed ? challenges[i].expected_count : undefined);
      states[i].text = r.text;
      states[i].throughput = r.throughput;
      if (parseNumbers(r.text).length < Math.max(80, Math.ceil(challenges[i].expected_count * 0.55)))
        throw coded2("有效数字不足", "insufficient_numbers");
      outputs[i] = { text: r.text, expected_count: challenges[i].expected_count };
      accepted++;
      states[i] = { ...states[i], status: r.capped ? "capped" : "done", state: r.capped ? "capped" : "done" };
    } catch (error) {
      if (signal?.aborted)
        throw coded2("已取消请求", "aborted");
      const e = error, message = e instanceof Error ? e.message : "请求失败";
      errors.push(message);
      states[i] = { ...states[i], status: `未采用：${message}`, state: "rejected", error: message, errorCode: e?.code, httpStatus: e?.httpStatus };
    }
    completed++;
    report(errors.length ? `已完成 ${completed} 次，${errors.length} 次未采用：${errors.at(-1)}` : `已完成 ${completed} 次请求`, i);
  };
  if (config.parallel) {
    const results = await Promise.allSettled(challenges.map((_, i) => run(i)));
    const failed = results.find((r) => r.status === "rejected");
    if (failed?.status === "rejected")
      throw failed.reason;
  } else {
    for (let i = 0;i < challenges.length; i++)
      await run(i);
  }
  if (!accepted) {
    const first = states.find((s) => s.state === "rejected");
    throw coded2(errors[0] || "没有获得有效输出", first?.errorCode || "no_output", { httpStatus: first?.httpStatus });
  }
  return outputs;
}

// shared/model-list.ts
var COMPLETION_SUFFIXES = ["/chat/completions", "/responses", "/messages"];
var LIST_TIMEOUT_MS = 30000;
var MAX_PAGES = 20;
var MAX_MODELS = 5000;
var KNOWN_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
var DEFAULT_REASONING_PARAMETERS = new Set(["reasoning", "reasoning_effort", "effort"]);
var FORMAT_REASONING_PARAMETERS = {
  openai: new Set(["reasoning_effort"]),
  responses: new Set(["reasoning", "reasoning_effort", "effort"]),
  anthropic: new Set(["effort", "reasoning_effort"]),
  gemini: new Set(["reasoning", "reasoning_effort", "effort"])
};
function modelsEndpoint(baseUrl) {
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw coded2("请输入有效的 Base URL", "invalid_base_url");
  }
  if (!(url.protocol === "https:" || url.protocol === "http:" && isLocalApiUrl(url)) || url.username || url.password || url.search || url.hash) {
    throw coded2("Base URL 格式不正确", "invalid_base_url");
  }
  let base = url.href.replace(/\/$/, "");
  let stripped = false;
  for (const suffix of COMPLETION_SUFFIXES) {
    if (base.endsWith(suffix)) {
      base = base.slice(0, -suffix.length);
      stripped = true;
      break;
    }
  }
  if (base.endsWith("/models"))
    return base;
  if (stripped || /\/v\d+(?:alpha|beta)?$/i.test(base))
    return `${base}/models`;
  return `${base}/v1/models`;
}
function modelsPageUrl(url, page) {
  if (!page?.afterId)
    return url;
  const next = new URL(url);
  next.searchParams.set(page.param ?? "after_id", page.afterId);
  return next.href;
}
var directModelsTransport = (url, config, signal, page) => {
  const headers = { Accept: "application/json" };
  if (config.format === "anthropic") {
    if (config.apiKey)
      headers["x-api-key"] = config.apiKey;
    headers["anthropic-version"] = "2023-06-01";
  } else if (config.format === "gemini") {
    if (config.apiKey)
      headers["x-goog-api-key"] = config.apiKey;
  } else if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }
  return fetch(modelsPageUrl(url, page), { method: "GET", headers, signal, redirect: "error" });
};
async function fetchModelList(config, transport = directModelsTransport, signal) {
  const url = modelsEndpoint(config.baseUrl);
  const timeout = AbortSignal.timeout(LIST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const models = [];
  const seen = new Set;
  let page;
  try {
    for (let i = 0;i < MAX_PAGES && models.length < MAX_MODELS; i++) {
      const response = await transport(url, config, combined, page);
      const { models: batch, next } = await readModelListResponse(response, modelsPageUrl(url, page), config.format);
      for (const model of batch) {
        if (seen.has(model.id))
          continue;
        seen.add(model.id);
        models.push(model);
        if (models.length >= MAX_MODELS)
          break;
      }
      if (!next)
        break;
      if (page && next.afterId === page.afterId && (next.param ?? "after_id") === (page.param ?? "after_id"))
        break;
      page = next;
    }
  } catch (error) {
    if (signal?.aborted)
      throw coded2("已取消请求", "aborted");
    if (timeout.aborted)
      throw coded2("上游请求超时，请重试", "timeout");
    if (error instanceof TypeError)
      throw coded2("API 连接失败，请检查地址和网络", "network");
    if (error instanceof Error) {
      const codedError = error;
      codedError.message = redactRequestValues(codedError.message, config);
      const details = isObject2(codedError.completionDetails) ? codedError.completionDetails : {};
      codedError.completionDetails = {
        ...details,
        url: details.url ?? url,
        body: typeof details.body === "string" ? bodyExcerpt(redactRequestValues(details.body, config)) : undefined
      };
      throw codedError;
    }
    throw coded2("调用失败", "network");
  }
  return models;
}
function parseModelList(payload, format) {
  const items = modelItems(payload);
  const models = items.map((item) => listedModel(item, format)).filter((model) => model !== null);
  return { models, next: paginationCursor(payload) };
}
function resolveReasoningEfforts(format, item) {
  if (item) {
    const efforts = effortsFromApi(item);
    if (efforts !== undefined)
      return { efforts, effortSource: efforts.length ? "api" : "none" };
    const parameters = parameterList(item);
    const allowed = format ? FORMAT_REASONING_PARAMETERS[format] : DEFAULT_REASONING_PARAMETERS;
    if (parameters && !parameters.some((name) => allowed.has(name.toLowerCase()))) {
      return { efforts: [], effortSource: "none" };
    }
  }
  const defaults = format === "gemini" ? GEMINI_THINKING_LEVELS : KNOWN_EFFORTS;
  return { efforts: [...defaults], effortSource: "fallback" };
}
async function readModelListResponse(response, requestUrl, format) {
  let body;
  try {
    body = await response.json();
  } catch {
    if (!response.ok) {
      throw httpFailure(response.status, `HTTP ${response.status}`, response.status === 404 ? undefined : "proxy_unavailable", requestUrl);
    }
    throw coded2("接口返回的不是 JSON 或流式数据", "not_json", { completionDetails: { url: requestUrl } });
  }
  if (!response.ok) {
    const record = isObject2(body) ? body : {};
    const error = isObject2(record.error) ? record.error : {};
    const message = stringValue(error.message) || stringValue(record.message) || `HTTP ${response.status}`;
    const code = error.code === "upstream_not_api" ? "upstream_not_api" : isOldProxyModelsRejection(response.status, message) ? "proxy_models_unsupported" : "http";
    throw httpFailure(response.status, `HTTP ${response.status}：${message}`, code, requestUrl, typeof body === "string" ? body : JSON.stringify(body, null, 2));
  }
  const parsed = parseModelList(body, format);
  if (isEmptyPayload(body) && !parsed.models.length) {}
  return parsed;
}
function isOldProxyModelsRejection(status, message) {
  return status === 400 && /must contain a model|API protocol is not supported|API request must contain/i.test(message);
}
function httpFailure(status, message, code = "http", url, body) {
  return coded2(message, code, { httpStatus: status, completionDetails: { url, body } });
}
var BODY_EXCERPT = 4000;
function bodyExcerpt(text) {
  return text.length > BODY_EXCERPT ? `${text.slice(0, BODY_EXCERPT)}…` : text;
}
function modelItems(payload) {
  if (Array.isArray(payload))
    return payload;
  if (!isObject2(payload))
    return [];
  if (Array.isArray(payload.data))
    return payload.data;
  if (Array.isArray(payload.models))
    return payload.models;
  if (isObject2(payload.data) && Array.isArray(payload.data.data))
    return payload.data.data;
  return [];
}
function listedModel(item, format) {
  if (typeof item === "string") {
    const id = item.trim();
    return id ? { id, ...resolveReasoningEfforts(format) } : null;
  }
  if (!isObject2(item))
    return null;
  const id = stringValue(item.id) || stringValue(item.model) || stringValue(item.model_id) || stringValue(item.modelId) || stringValue(item.name);
  if (!id)
    return null;
  const display = stringValue(item.display_name) || stringValue(item.displayName) || stringValue(item.name) || stringValue(item.model_name);
  const ownedBy = stringValue(item.owned_by) || stringValue(item.ownedBy) || stringValue(item.publisher);
  return {
    id,
    name: display && display !== id ? display : undefined,
    ownedBy: ownedBy || undefined,
    ...resolveReasoningEfforts(format, item)
  };
}
function paginationCursor(payload) {
  if (!isObject2(payload))
    return;
  const lastId = stringValue(payload.last_id) || stringValue(payload.lastId);
  if ((payload.has_more === true || payload.hasMore === true) && lastId)
    return { afterId: lastId, param: "after_id" };
  const startingAfter = stringValue(payload.starting_after) || stringValue(payload.startingAfter);
  if (startingAfter)
    return { afterId: startingAfter, param: "starting_after" };
  const nextPageToken = stringValue(payload.next_page_token);
  if (nextPageToken && !/^https?:/i.test(nextPageToken))
    return { afterId: nextPageToken, param: "page_token" };
  const nextPageTokenCamel = stringValue(payload.nextPageToken);
  if (nextPageTokenCamel && !/^https?:/i.test(nextPageTokenCamel))
    return { afterId: nextPageTokenCamel, param: "pageToken" };
  const nextCursor = stringValue(payload.next_cursor);
  if (nextCursor && !/^https?:/i.test(nextCursor))
    return { afterId: nextCursor, param: "cursor" };
  return;
}
function effortsFromApi(item) {
  const buckets = [
    item.supported_reasoning_efforts,
    item.reasoning_efforts,
    item.supported_efforts
  ];
  if (isObject2(item.reasoning)) {
    const reasoning = item.reasoning;
    buckets.push(reasoning.efforts, reasoning.supported_efforts, reasoning.effort_options, reasoning.supported_reasoning_efforts);
  }
  buckets.push(item.reasoning_effort);
  for (const bucket of buckets) {
    const values = normalizeEfforts(bucket);
    if (values.length)
      return values;
  }
  return buckets.some((bucket) => Array.isArray(bucket) && bucket.length === 0) ? [] : undefined;
}
function normalizeEfforts(value) {
  if (typeof value === "string") {
    const trimmed = canonicalizeEffort(value);
    return trimmed ? [trimmed] : [];
  }
  if (!Array.isArray(value))
    return [];
  const efforts = [];
  const seen = new Set;
  for (const entry of value) {
    const label = typeof entry === "string" ? entry : isObject2(entry) ? stringValue(entry.name) || stringValue(entry.id) || stringValue(entry.value) || stringValue(entry.effort) : typeof entry === "number" && Number.isFinite(entry) ? String(entry) : "";
    const normalized = canonicalizeEffort(label);
    if (!normalized || seen.has(normalized))
      continue;
    seen.add(normalized);
    efforts.push(normalized);
  }
  return efforts;
}
function canonicalizeEffort(value) {
  const trimmed = value.trim();
  if (!trimmed)
    return "";
  const key = trimmed.toLowerCase().replace(/[\s_]+/g, "").replace("x-high", "xhigh");
  const known = KNOWN_EFFORTS.find((effort) => effort === key);
  return known ?? trimmed;
}
function parameterList(item) {
  const value = item.supported_parameters ?? item.supported_parameter ?? item.parameters;
  if (!Array.isArray(value))
    return;
  return value.map((entry) => typeof entry === "string" ? entry : isObject2(entry) ? stringValue(entry.name) || stringValue(entry.id) : "").filter(Boolean);
}
function isEmptyPayload(payload) {
  if (payload == null)
    return true;
  if (Array.isArray(payload))
    return payload.length === 0;
  return isObject2(payload) && !modelItems(payload).length;
}
function isObject2(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function stringValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

// shared/types.ts
var API_FORMATS = ["openai", "responses", "anthropic", "gemini"];
var isApiFormat = (value) => API_FORMATS.includes(value);

// worker/main.js
var MAX_BODY_BYTES = 128 * 1024;
var ENDPOINT_SUFFIXES = { openai: "/chat/completions", responses: "/responses", anthropic: "/messages" };
var FORMATS = [...Object.keys(ENDPOINT_SUFFIXES), "gemini"];
var MODELS_CURSOR_PARAMS = new Set(["after_id", "starting_after", "page_token", "pageToken", "cursor"]);
var rejection = (status, message) => Object.assign(new Error(message), { status });
var reservedHeaders = new Set([
  "authorization",
  "api-key",
  "x-api-key",
  "x-goog-api-key",
  "x-auth-token",
  "x-access-token",
  "x-goog-authuser",
  "cookie",
  "cookie2",
  "set-cookie",
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "te",
  "trailer",
  "expect",
  "via",
  "origin",
  "referer",
  "forwarded",
  "x-real-ip",
  "true-client-ip",
  "x-client-ip",
  "x-original-url",
  "x-rewrite-url",
  "accept-charset",
  "accept-encoding",
  "x-forwarded",
  "x-original-host",
  "x-original-forwarded-for",
  "date",
  "dnt",
  "permissions-policy",
  "x-http-method",
  "x-http-method-override",
  "x-method-override"
]);
function headerOverrides(entries) {
  const result = Object.create(null);
  let bytes = 0;
  if (entries.length > 16)
    throw rejection(400, "header_limit");
  for (const [key, value] of entries) {
    const name = key.toLowerCase();
    if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(key) || typeof value !== "string" || !/^[\x20-\x7e]+$/.test(value) || !value.trim() || Object.hasOwn(result, name))
      throw rejection(400, "invalid_headers");
    if (reservedHeaders.has(name) || /^(?:cf-|sec-|content-|proxy-|x-forwarded-|x-envoy-|access-control-|x-dubias-)/.test(name)) {
      throw rejection(400, "protected_header");
    }
    bytes += name.length + value.trim().length + 4;
    if (bytes > 8192)
      throw rejection(400, "header_limit");
    result[name] = value.trim();
  }
  return result;
}

// agent/core.ts
var __dirname = "D:\\Projects\\GitHub\\Dubias-Desktop\\agent";
var SERVICE_NAME = "Dubias Desktop Agent API";
var DEFAULT_API_PORT = 17365;
var PROFILES_FILE = "api-profiles.json";
var SENSITIVE_HEADER_RE = /^(?:authorization|proxy-authorization|api-key|x-api-key|x-goog-api-key|x-auth-token|x-access-token|cookie|set-cookie)$/i;
var SK_TOKEN_RE = /\bsk-(?:ant-)?[A-Za-z0-9_-]{10,}\b/g;
var BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi;

class AgentError extends Error {
  status;
  code;
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
var engineCache = new Map;
function readCompressedPart(dataDir, manifest, name) {
  const entry = manifest[name];
  if (!entry || !Array.isArray(entry.parts) || !entry.parts.length)
    throw new Error(`指纹库清单缺少 ${name}`);
  const buffers = entry.parts.map((part) => import_node_fs.default.readFileSync(import_node_path.default.join(dataDir, "chunks", part)));
  return import_fzstd.decompress(new Uint8Array(Buffer.concat(buffers)));
}
function resolveDataDir(explicit) {
  const candidates = [
    explicit,
    process.env.DUBIAS_DATA_DIR,
    import_node_path.default.join(__dirname, "data"),
    import_node_path.default.join(__dirname, "..", "web", "public", "data"),
    import_node_path.default.join(process.cwd(), "web", "public", "data")
  ].filter((x) => Boolean(x)).map((x) => import_node_path.default.resolve(x));
  for (const dir of candidates) {
    if (import_node_fs.default.existsSync(import_node_path.default.join(dir, "manifest.json")))
      return dir;
  }
  throw new Error(`未找到内置指纹库目录（manifest.json）。已检查：${candidates.join("；")}`);
}
function resolveStoreDir(explicit) {
  if (explicit)
    return import_node_path.default.resolve(explicit);
  if (process.env.DUBIAS_USER_DATA)
    return import_node_path.default.resolve(process.env.DUBIAS_USER_DATA);
  if (process.env.APPDATA)
    return import_node_path.default.join(process.env.APPDATA, "Dubias");
  return import_node_path.default.join(import_node_os.default.homedir(), ".dubias");
}
function createContext(options = {}) {
  const storeDir = resolveStoreDir(options.storeDir);
  import_node_fs.default.mkdirSync(storeDir, { recursive: true });
  return {
    dataDir: resolveDataDir(options.dataDir),
    storeDir,
    version: options.version || process.env.DUBIAS_VERSION || "1.0.0"
  };
}
function getEngine(dataDir) {
  const hit = engineCache.get(dataDir);
  if (hit)
    return hit;
  const manifest = JSON.parse(import_node_fs.default.readFileSync(import_node_path.default.join(dataDir, "manifest.json"), "utf8"));
  const bank = JSON.parse(new TextDecoder().decode(readCompressedPart(dataDir, manifest, "bank_index.json")));
  const detector = decodeDetector(readCompressedPart(dataDir, manifest, "shared_detector.bin"));
  const loaded = { bank, detector };
  engineCache.set(dataDir, loaded);
  return loaded;
}
function collectSecrets(value, acc = []) {
  if (typeof value === "string") {
    if (value.trim().length >= 4)
      acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value)
      collectSecrets(item, acc);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value))
      collectSecrets(item, acc);
  }
  return acc;
}
function redactText(text, secrets = []) {
  let out = text;
  for (const secret of secrets) {
    if (!secret || secret.length < 4)
      continue;
    out = out.split(secret).join("[REDACTED]");
    const escaped = JSON.stringify(secret).slice(1, -1);
    if (escaped && escaped !== secret)
      out = out.split(escaped).join("[REDACTED]");
  }
  return out.replace(SK_TOKEN_RE, "[REDACTED]").replace(BEARER_RE, "Bearer [REDACTED]");
}
function sanitizeOutput(value, secrets = []) {
  const known = collectSecrets(value && typeof value === "object" ? pickSecretFields(value) : null, [...secrets]);
  const walk = (v) => {
    if (typeof v === "string")
      return redactText(v, known);
    if (Array.isArray(v))
      return v.map(walk);
    if (v && typeof v === "object") {
      const out = {};
      for (const [k, item] of Object.entries(v)) {
        if (/^(?:apiKey|api_key|authorization|x-api-key|x-goog-api-key)$/i.test(k))
          continue;
        out[k] = walk(item);
      }
      return out;
    }
    return v;
  };
  return walk(value);
}
function pickSecretFields(v) {
  const out = {};
  for (const k of ["apiKey", "api_key"])
    if (typeof v[k] === "string")
      out[k] = v[k];
  return out;
}
function describeError(error, secrets = []) {
  const err = error;
  const raw = err && typeof err.message === "string" ? err.message : String(error);
  const cleaned = redactRequestValues(redactText(raw, secrets), { apiKey: secrets[0] || "", headers: {} }).slice(0, 1000);
  return {
    message: cleaned,
    code: err && typeof err.code === "string" ? err.code : undefined,
    httpStatus: err && typeof err.httpStatus === "number" ? err.httpStatus : undefined
  };
}
function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function str(value, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}
function clampInt(value, fallback, min, max, label) {
  if (value === undefined || value === null || value === "")
    return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max)
    throw new AgentError(400, "invalid_param", `${label} 必须是 ${min} 到 ${max} 之间的整数`);
  return n;
}
function bool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}
function validateBaseUrl(raw) {
  const text = str(raw);
  if (!text)
    throw new AgentError(400, "invalid_base_url", "缺少接口地址 baseUrl");
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new AgentError(400, "invalid_base_url", "baseUrl 不是合法网址，例如 http://127.0.0.1:8000/v1 或 https://api.example.com/v1");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw new AgentError(400, "invalid_base_url", "baseUrl 只支持 http:// 或 https://");
  if (url.username || url.password)
    throw new AgentError(400, "invalid_base_url", "baseUrl 中不能包含用户名或密码，请使用 apiKey 参数");
  return text.replace(/\/+$/, "");
}
function parseCustomHeaders(input) {
  if (input === undefined || input === null || input === "")
    return {};
  let entries;
  if (typeof input === "string") {
    entries = input.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
      const i = line.indexOf(":");
      return [i < 1 ? "" : line.slice(0, i).trim(), line.slice(i + 1).trim()];
    });
  } else if (typeof input === "object" && !Array.isArray(input)) {
    for (const key of Object.keys(input)) {
      if (SENSITIVE_HEADER_RE.test(key))
        throw new AgentError(400, "protected_header", "自定义请求头不能携带密钥类请求头（如 Authorization、x-api-key），请改用 apiKey 参数");
    }
    entries = Object.entries(input);
  } else {
    throw new AgentError(400, "invalid_headers", "customHeaders 必须是「名称: 值」多行文本或字符串键值对象");
  }
  try {
    return { ...headerOverrides(entries) };
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "protected_header")
      throw new AgentError(400, "protected_header", "自定义请求头包含被保护的请求头（如 Authorization、Content-Type、Cookie 等），密钥请放在 apiKey 参数中");
    if (code === "header_limit")
      throw new AgentError(400, "header_limit", "自定义请求头数量或总大小超出限制（最多 16 个、共 8 KiB）");
    throw new AgentError(400, "invalid_headers", "自定义请求头格式不正确（每行一个「名称: 值」，值为可打印字符）");
  }
}
function formatAnalysis(a) {
  return {
    prediction: a.prediction,
    predictionName: a.prediction_name,
    familyPredictionName: a.family_prediction_name,
    probability: a.probability,
    decision: a.decision ?? null,
    usedOutputs: a.used_outputs,
    evidence: { label: a.evidence.label, reason: a.evidence.reason, insufficient: a.evidence.insufficient },
    topCandidates: a.results.slice(0, 10).map((r) => ({
      model: r.model,
      displayName: r.display_name,
      family: r.family,
      score: r.score,
      probability: r.probability
    })),
    diagnostics: a.diagnostics.map((d) => ({
      index: d.index,
      parsedNumbers: d.parsed_numbers,
      minimumNumbers: d.minimum_numbers,
      accepted: d.accepted
    }))
  };
}
function analyzeReplies(ctx, input) {
  const obj = asRecord(input);
  const rawOutputs = obj.outputs;
  if (!Array.isArray(rawOutputs) || rawOutputs.length < 1 || rawOutputs.length > 12) {
    throw new AgentError(400, "invalid_param", 'outputs 必须是 1 到 12 条回答组成的数组，每项形如 { "text": "1, 2, 3...", "expected_count": 300 }');
  }
  const outputs = rawOutputs.map((item, idx) => {
    const r = asRecord(item);
    const text = typeof r.text === "string" ? r.text : "";
    if (!text.trim())
      throw new AgentError(400, "invalid_param", `第 ${idx + 1} 条回答 text 为空`);
    const expected = clampInt(r.expected_count, 300, 10, 1e4, `第 ${idx + 1} 条 expected_count`);
    return { text, expected_count: expected };
  });
  const { bank, detector } = getEngine(ctx.dataDir);
  const analysis = analyzeSharedOutputs(outputs, bank, detector, { allowPartial: bool(obj.allowPartial, true) });
  return formatAnalysis(analysis);
}
function listReferenceModels(ctx) {
  const { bank } = getEngine(ctx.dataDir);
  return {
    count: bank.models.length,
    builtAt: bank.built_at,
    models: bank.models.map((m) => ({ id: m.id, displayName: m.display_name, family: m.family_name || m.family, responseCount: m.response_count }))
  };
}
function normalizeFormat(raw) {
  if (raw === undefined || raw === null || raw === "")
    return "openai";
  if (!isApiFormat(raw))
    throw new AgentError(400, "invalid_param", "format 只支持 openai（Chat Completions）、responses（Responses）、anthropic（Claude Messages）、gemini（Gemini）之一");
  return raw;
}
function resolveApiKey(input) {
  if (typeof input.apiKey === "string" && input.apiKey.trim())
    return input.apiKey.trim();
  if (typeof input.api_key === "string" && input.api_key.trim())
    return input.api_key.trim();
  if (process.env.DUBIAS_API_KEY && process.env.DUBIAS_API_KEY.trim())
    return process.env.DUBIAS_API_KEY.trim();
  return "";
}
async function listModels(ctx, input, signal) {
  const obj = asRecord(input);
  const customHeaders = parseCustomHeaders(obj.customHeaders ?? obj.headers);
  const apiKey = resolveApiKey(obj);
  const format = normalizeFormat(obj.format);
  const modelListConfig = { baseUrl: validateBaseUrl(obj.baseUrl), apiKey, format, headers: customHeaders };
  const transport = (url, cfg, sig, page) => {
    const headers = { Accept: "application/json" };
    if (cfg.format === "anthropic") {
      if (cfg.apiKey)
        headers["x-api-key"] = cfg.apiKey;
      headers["anthropic-version"] = "2023-06-01";
    } else if (cfg.format === "gemini") {
      if (cfg.apiKey)
        headers["x-goog-api-key"] = cfg.apiKey;
    } else if (cfg.apiKey)
      headers.Authorization = `Bearer ${cfg.apiKey}`;
    for (const [k, v] of Object.entries(customHeaders))
      headers[k] = v;
    return fetch(modelsPageUrl(url, page), { method: "GET", headers, signal: sig, redirect: "error", credentials: "omit", cache: "no-store" });
  };
  try {
    const models = await fetchModelList(modelListConfig, transport, signal);
    return {
      count: models.length,
      models: models.map((m) => ({ id: m.id, name: m.name, ownedBy: m.ownedBy, efforts: m.efforts, effortSource: m.effortSource }))
    };
  } catch (error) {
    const info = describeError(error, [apiKey, ...Object.values(customHeaders)]);
    throw new AgentError(info.httpStatus && info.httpStatus >= 400 && info.httpStatus < 600 ? 502 : 502, info.code || "upstream_error", info.message);
  }
}
function resolveDetectSpec(base, overrides = {}) {
  const merged = { ...base };
  for (const [k, v] of Object.entries(overrides))
    if (v !== undefined)
      merged[k] = v;
  const baseUrl = validateBaseUrl(merged.baseUrl);
  const model = str(merged.model);
  if (!model)
    throw new AgentError(400, "invalid_param", "缺少模型名称 model");
  const apiKey = resolveApiKey(merged);
  const customHeaders = parseCustomHeaders(merged.customHeaders ?? merged.headers);
  const serviceTierRaw = merged.serviceTier === undefined || merged.serviceTier === null || merged.serviceTier === "" ? "default" : merged.serviceTier;
  if (!isServiceTier(serviceTierRaw))
    throw new AgentError(400, "invalid_param", "serviceTier 取值不正确");
  const format = normalizeFormat(merged.format);
  const config = {
    baseUrl,
    apiKey,
    model,
    format,
    effort: str(merged.effort, ""),
    serviceTier: serviceTierRaw,
    stream: bool(merged.stream, true),
    parallel: bool(merged.parallel, true),
    relaxed: bool(merged.relaxed, true),
    headers: customHeaders
  };
  return {
    config,
    customHeaders,
    rounds: clampInt(merged.rounds, 1, 1, 5, "rounds"),
    timeoutMs: clampInt(merged.timeoutMs, 180000, 1e4, 600000, "timeoutMs"),
    allowPartial: bool(merged.allowPartial, true),
    secrets: [apiKey, ...Object.values(customHeaders)].filter(Boolean)
  };
}
async function detectModel(ctx, input, options = {}) {
  const obj = asRecord(input);
  const spec = resolveDetectSpec(options.base || {}, obj);
  const { bank, detector } = getEngine(ctx.dataDir);
  const customHeaders = spec.customHeaders;
  const transport = (url, cfg, body, sig) => {
    const stream = cfg.format === "gemini" ? cfg.stream ?? true : Boolean(body.stream);
    const headers = { ...completionHeaders(cfg, cfg.apiKey, stream) };
    if (isOpenCodeUrl(url))
      headers["x-opencode-session"] = openCodeSessionId();
    for (const [k, v] of Object.entries(customHeaders))
      headers[k] = v;
    const payload = { ...body };
    if (cfg.format === "responses")
      delete payload.max_output_tokens;
    else if (cfg.format === "openai") {
      delete payload.max_tokens;
    }
    return fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: sig,
      redirect: "error",
      credentials: "omit",
      cache: "no-store"
    });
  };
  const startedAt = Date.now();
  const roundsResult = [];
  for (let round = 1;round <= spec.rounds; round++) {
    if (options.signal?.aborted)
      throw new AgentError(499, "aborted", "检测已取消");
    const timeoutSignal = AbortSignal.timeout(spec.timeoutMs);
    const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal;
    const challenges = generateChallenges(3);
    let lastProgress = { completed: 0, total: 3, accepted: 0 };
    try {
      const outputs = await testApi(spec.config, challenges, (p) => {
        lastProgress = { completed: p.completed, total: p.total, accepted: p.accepted };
        options.onProgress?.({ round, rounds: spec.rounds, ...lastProgress });
      }, signal, transport);
      const analysis = analyzeSharedOutputs(outputs, bank, detector, { allowPartial: spec.allowPartial });
      roundsResult.push(formatAnalysis(analysis));
    } catch (error) {
      if (options.signal?.aborted)
        throw new AgentError(499, "aborted", "检测已取消");
      const info = describeError(error, spec.secrets);
      const suffix = spec.rounds > 1 ? `（第 ${round} 轮，已完成 ${lastProgress.completed}/${lastProgress.total}）` : "";
      throw new AgentError(info.httpStatus ? 502 : 502, info.code || "detect_failed", `${info.message}${suffix}`);
    }
  }
  const topFirst = roundsResult.map((r) => r.predictionName || r.prediction).filter(Boolean);
  const votes = new Map;
  for (const name of topFirst)
    votes.set(name, (votes.get(name) || 0) + 1);
  const topVote = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    model: spec.config.model,
    format: spec.config.format,
    roundsCompleted: roundsResult.length,
    durationMs: Date.now() - startedAt,
    summary: {
      topPrediction: topFirst[0] ?? null,
      consensusPrediction: topVote ? topVote[0] : null,
      consensusRounds: topVote ? topVote[1] : 0,
      consistent: spec.rounds === 1 ? null : votes.size === 1
    },
    ...spec.rounds === 1 ? { analysis: roundsResult[0] } : { rounds: roundsResult },
    note: "结果为内置参考型号库内的相似度排名，供排查参考，不构成唯一结论；内置库未收录的型号不会出现在候选中。"
  };
}
function readProfilesFile(storeDir) {
  const file = import_node_path.default.join(storeDir, PROFILES_FILE);
  if (!import_node_fs.default.existsSync(file))
    return [];
  try {
    const parsed = JSON.parse(import_node_fs.default.readFileSync(file, "utf8"));
    if (!parsed || !Array.isArray(parsed.profiles))
      return [];
    return parsed.profiles.filter((p) => p && typeof p.name === "string");
  } catch {
    return [];
  }
}
function writeProfilesFile(storeDir, profiles) {
  import_node_fs.default.mkdirSync(storeDir, { recursive: true });
  const file = import_node_path.default.join(storeDir, PROFILES_FILE);
  const tmp = `${file}.${process.pid}.tmp`;
  import_node_fs.default.writeFileSync(tmp, JSON.stringify({ version: 1, profiles }, null, 2), { encoding: "utf8", mode: 384 });
  import_node_fs.default.renameSync(tmp, file);
}
function listProfiles(ctx) {
  return { profiles: readProfilesFile(ctx.storeDir), note: "此处只保存接口地址、模型名与非敏感参数；API Key 永不写入档案文件。" };
}
function saveProfile(ctx, input) {
  const obj = asRecord(input);
  const name = str(obj.name);
  if (!name || name.length > 60 || /[\x00-\x1f]/.test(name))
    throw new AgentError(400, "invalid_param", "配置名称 name 必填，长度 1 到 60 个字符");
  const hadApiKey = Boolean(str(obj.apiKey) || str(obj.api_key));
  const profile = {
    name,
    baseUrl: validateBaseUrl(obj.baseUrl),
    model: str(obj.model),
    format: normalizeFormat(obj.format),
    effort: str(obj.effort, ""),
    serviceTier: isServiceTier(obj.serviceTier) ? obj.serviceTier : "default",
    stream: bool(obj.stream, true),
    parallel: bool(obj.parallel, true),
    relaxed: bool(obj.relaxed, true),
    customHeaders: parseCustomHeaders(obj.customHeaders ?? obj.headers),
    updatedAt: new Date().toISOString()
  };
  const profiles = readProfilesFile(ctx.storeDir).filter((p) => p.name !== name);
  profiles.push(profile);
  writeProfilesFile(ctx.storeDir, profiles);
  const onDisk = import_node_fs.default.readFileSync(import_node_path.default.join(ctx.storeDir, PROFILES_FILE), "utf8");
  const incomingKey = str(obj.apiKey) || str(obj.api_key);
  if (incomingKey && onDisk.includes(incomingKey)) {
    throw new AgentError(500, "key_persistence_guard", "内部保护触发：拒绝将 API Key 写入档案文件");
  }
  return { saved: profile, apiKeyStored: false, note: hadApiKey ? "你传入的 apiKey 已被忽略，没有写入磁盘。调用检测时请当次传 apiKey 或设置环境变量 DUBIAS_API_KEY。" : "配置已保存（不含 API Key）。" };
}
function deleteProfile(ctx, input) {
  const name = str(asRecord(input).name);
  if (!name)
    throw new AgentError(400, "invalid_param", "缺少要删除的配置名称 name");
  const before = readProfilesFile(ctx.storeDir);
  const after = before.filter((p) => p.name !== name);
  writeProfilesFile(ctx.storeDir, after);
  return { deleted: before.length !== after.length, name };
}
function getProfileBase(ctx, name) {
  const target = str(name);
  const found = readProfilesFile(ctx.storeDir).find((p) => p.name === target);
  if (!found)
    throw new AgentError(404, "profile_not_found", `未找到名为「${target}」的配置档案`);
  return { ...found };
}
// agent/http.ts
var import_node_http = __toESM(require("node:http"), 1);
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_node_path2 = __toESM(require("node:path"), 1);
var MAX_BODY_BYTES2 = 2 * 1024 * 1024;
var MAX_HISTORY = 50;
var MAX_CONCURRENT_DETECT = 2;
function publicTask(t) {
  return {
    taskId: t.id,
    kind: t.kind,
    status: t.status,
    createdAt: t.createdAt,
    finishedAt: t.finishedAt,
    progress: t.progress,
    ...t.model ? { model: t.model } : {},
    ...t.result !== undefined ? { result: t.result } : {},
    ...t.error ? { error: t.error } : {}
  };
}
function toDesktopView(raw) {
  const b = (k, def) => raw[k] === undefined ? def : raw[k];
  return {
    id: String(raw.id || ""),
    name: String(raw.name || ""),
    baseUrl: String(raw.baseUrl || ""),
    model: String(raw.model || ""),
    format: String(raw.format || "openai"),
    effort: String(raw.effort || ""),
    serviceTier: String(b("serviceTier", "default")),
    stream: Boolean(b("stream", true)),
    parallel: Boolean(b("parallel", true)),
    relaxed: Boolean(b("relaxed", true)),
    customHeaders: String(raw.customHeaders || ""),
    hasApiKey: Boolean(raw.apiKey)
  };
}
async function startAgentHttpServer(options) {
  const { ctx } = options;
  const infoFile = import_node_path2.default.join(ctx.storeDir, "agent-api.json");
  const host = "127.0.0.1";
  const requestedPort = options.port !== undefined ? options.port : Number(process.env.DUBIAS_API_PORT) || DEFAULT_API_PORT;
  let token = "";
  try {
    const prev = JSON.parse(import_node_fs2.default.readFileSync(infoFile, "utf8"));
    if (prev && typeof prev.token === "string" && prev.token.length >= 32)
      token = prev.token;
  } catch {}
  if (!token)
    token = import_node_crypto.default.randomBytes(32).toString("hex");
  const tokenBuf = Buffer.from(token, "utf8");
  const tasks = new Map;
  const startedAt = Date.now();
  const prune = () => {
    const finished = [...tasks.values()].filter((t) => t.status !== "running").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    while (finished.length > MAX_HISTORY) {
      const oldest = finished.shift();
      if (oldest)
        tasks.delete(oldest.id);
    }
  };
  const launchDetect = (input, base) => {
    const runningCount = [...tasks.values()].filter((t) => t.status === "running").length;
    if (runningCount >= (options.maxConcurrent ?? MAX_CONCURRENT_DETECT)) {
      throw new AgentError(429, "busy", `当前已有 ${runningCount} 个检测任务正在运行，请等待完成后再提交`);
    }
    const id = import_node_crypto.default.randomUUID();
    const controller = new AbortController;
    const secretPool = [
      typeof input.apiKey === "string" ? input.apiKey : "",
      ...base && typeof base.apiKey === "string" ? [base.apiKey] : [],
      process.env.DUBIAS_API_KEY || ""
    ].filter(Boolean);
    const task = {
      id,
      kind: "detect",
      status: "running",
      createdAt: new Date().toISOString(),
      progress: { round: 1, rounds: Number(input.rounds) || 1, completed: 0, total: 3, accepted: 0 },
      model: typeof input.model === "string" ? input.model : base && typeof base.model === "string" ? base.model : undefined,
      controller,
      secrets: secretPool
    };
    task.promise = (async () => {
      try {
        const result = await detectModel(ctx, input, {
          base,
          signal: controller.signal,
          onProgress: (p) => {
            task.progress = p;
          }
        });
        if (controller.signal.aborted) {
          task.status = "cancelled";
        } else {
          task.status = "completed";
          task.result = result;
        }
      } catch (error) {
        const err = error;
        task.status = controller.signal.aborted || err?.code === "aborted" ? "cancelled" : "failed";
        if (task.status === "failed") {
          task.error = { message: err?.message || String(error), code: err?.code };
        }
      } finally {
        task.finishedAt = new Date().toISOString();
        prune();
      }
    })();
    tasks.set(id, task);
    return task;
  };
  const readBody = (req) => new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES2) {
        reject(new AgentError(413, "body_too_large", "请求体过大（上限 2 MiB）"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8").trim();
        if (!text)
          return resolve({});
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
          return reject(new AgentError(400, "invalid_json", "JSON 请求体必须是对象"));
        resolve(parsed);
      } catch (e) {
        if (e instanceof AgentError)
          reject(e);
        else
          reject(new AgentError(400, "invalid_json", "JSON 请求体解析失败"));
      }
    });
    req.on("error", () => reject(new AgentError(400, "request_aborted", "读取请求失败")));
  });
  const handle = async (req, res) => {
    const send = (status, payload, secrets = []) => {
      if (res.writableEnded || res.destroyed)
        return;
      const body = JSON.stringify(sanitizeOutput(payload, secrets));
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      });
      res.end(body);
    };
    try {
      if (req.headers.origin) {
        return send(403, { error: { code: "browser_origin_forbidden", message: "本接口只供本机命令行工具、Agent 或服务端软件调用，不接受浏览器来源请求" } });
      }
      if (req.method === "OPTIONS") {
        return send(403, { error: { code: "cors_disabled", message: "本接口不开放 CORS" } });
      }
      const url = new URL(req.url || "/", `http://${host}`);
      const pathname = url.pathname.replace(/\/+$/, "") || "/";
      if (pathname === "/v1/health" && req.method === "GET") {
        return send(200, { ok: true, name: SERVICE_NAME, version: ctx.version, uptimeMs: Date.now() - startedAt, runningTasks: [...tasks.values()].filter((t) => t.status === "running").length });
      }
      const auth = req.headers.authorization || "";
      const got = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      const gotBuf = Buffer.from(got, "utf8");
      if (gotBuf.length !== tokenBuf.length || !import_node_crypto.default.timingSafeEqual(gotBuf, tokenBuf)) {
        res.setHeader("WWW-Authenticate", "Bearer");
        return send(401, { error: { code: "unauthorized", message: "缺少或无效的访问令牌，请在请求头携带 Authorization: Bearer <token>" } });
      }
      if (req.method !== "GET") {
        const ct = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
        if (ct !== "application/json")
          return send(415, { error: { code: "unsupported_media_type", message: "请求体必须使用 Content-Type: application/json" } });
      }
      if (pathname === "/v1/reference/models" && req.method === "GET") {
        return send(200, listReferenceModels(ctx));
      }
      if (pathname === "/v1/analyze" && req.method === "POST") {
        const body = await readBody(req);
        return send(200, analyzeReplies(ctx, body));
      }
      if (pathname === "/v1/models" && req.method === "POST") {
        const body = await readBody(req);
        const result = await listModels(ctx, body);
        const key = typeof body.apiKey === "string" ? body.apiKey : "";
        return send(200, result, key ? [key] : []);
      }
      if (pathname === "/v1/profiles" && req.method === "GET") {
        return send(200, listProfiles(ctx));
      }
      if (pathname === "/v1/profiles" && req.method === "POST") {
        const body = await readBody(req);
        const incomingKey = typeof body.apiKey === "string" ? body.apiKey : "";
        return send(200, saveProfile(ctx, body), incomingKey ? [incomingKey] : []);
      }
      if (pathname.startsWith("/v1/profiles/") && req.method === "DELETE") {
        const name = decodeURIComponent(pathname.slice("/v1/profiles/".length));
        return send(200, deleteProfile(ctx, { name }));
      }
      if (pathname === "/v1/desktop-profiles" && req.method === "GET") {
        if (!options.loadDesktopProfiles)
          return send(503, { error: { code: "unavailable", message: "桌面配置读取不可用" } });
        const list = await options.loadDesktopProfiles();
        return send(200, { profiles: list.map((p) => toDesktopView(p)), note: "返回的桌面预设已脱敏（不含明文 API Key）。要用桌面已存的密钥做检测，请把 desktopProfileId 传给 /v1/detect。" });
      }
      if (pathname === "/v1/detect" && req.method === "POST") {
        const body = await readBody(req);
        let base;
        let extraSecrets = [];
        const profileName = typeof body.profile === "string" ? body.profile.trim() : "";
        const desktopId = typeof body.desktopProfileId === "string" ? body.desktopProfileId.trim() : "";
        if (profileName && desktopId)
          throw new AgentError(400, "invalid_param", "profile 与 desktopProfileId 只能二选一");
        if (profileName)
          base = getProfileBase(ctx, profileName);
        if (desktopId) {
          if (!options.loadDesktopProfiles)
            throw new AgentError(503, "unavailable", "桌面预设读取不可用");
          const all = await options.loadDesktopProfiles();
          const found = all.find((p) => String(p.id) === desktopId);
          if (!found)
            throw new AgentError(404, "profile_not_found", "桌面应用中不存在该 desktopProfileId 的预设");
          base = {
            baseUrl: found.baseUrl,
            model: found.model,
            format: found.format,
            effort: found.effort,
            serviceTier: found.serviceTier,
            stream: found.stream,
            parallel: found.parallel,
            relaxed: found.relaxed,
            customHeaders: found.customHeaders,
            apiKey: found.apiKey
          };
          if (typeof found.apiKey === "string" && found.apiKey)
            extraSecrets = [found.apiKey];
        }
        const directKey = typeof body.apiKey === "string" ? body.apiKey : "";
        const secrets = [...directKey ? [directKey] : [], ...extraSecrets];
        const task = launchDetect(body, base);
        const waitMsRaw = Number(url.searchParams.get("wait_ms"));
        const waitMs = Number.isFinite(waitMsRaw) && waitMsRaw > 0 ? Math.min(Math.floor(waitMsRaw), 120000) : 0;
        if (waitMs > 0 && task.promise) {
          await Promise.race([task.promise, new Promise((resolve) => setTimeout(resolve, waitMs))]);
        }
        return send(task.status === "running" ? 202 : 200, publicTask(task), secrets);
      }
      if (pathname === "/v1/tasks" && req.method === "GET") {
        return send(200, { tasks: [...tasks.values()].map((t) => publicTask(t)) });
      }
      if (pathname.startsWith("/v1/tasks/")) {
        const rest = pathname.slice("/v1/tasks/".length);
        const [id, action] = rest.split("/");
        const task = tasks.get(id);
        if (!task)
          return send(404, { error: { code: "not_found", message: "未找到该任务（可能已完成太久被清理，或桌面应用重启过）" } });
        if (!action && req.method === "GET") {
          const waitMsRaw = Number(url.searchParams.get("wait_ms"));
          const waitMs = Number.isFinite(waitMsRaw) && waitMsRaw > 0 ? Math.min(Math.floor(waitMsRaw), 120000) : 0;
          if (waitMs > 0 && task.promise)
            await Promise.race([task.promise, new Promise((r) => setTimeout(r, waitMs))]);
          return send(200, publicTask(task));
        }
        if (action === "cancel" && req.method === "POST") {
          await readBody(req);
          if (task.status === "running")
            task.controller.abort();
          if (task.promise)
            await Promise.race([task.promise, new Promise((r) => setTimeout(r, 5000))]);
          return send(200, publicTask(task));
        }
      }
      return send(404, { error: { code: "not_found", message: `未找到接口路径：${req.method} ${pathname}` } });
    } catch (error) {
      if (error instanceof AgentError) {
        return send(error.status >= 500 ? 502 : error.status, { error: { code: error.code, message: error.message } });
      }
      const message = error instanceof Error ? error.message : String(error);
      return send(500, { error: { code: "internal_error", message: message.replace(/sk-[A-Za-z0-9_-]+/g, "[REDACTED]") } });
    }
  };
  const server = import_node_http.default.createServer((req, res) => {
    handle(req, res);
  });
  const maxPort = requestedPort === 0 ? 0 : requestedPort + 20;
  let boundPort = -1;
  for (let candidate = requestedPort;; candidate++) {
    try {
      await new Promise((resolve, reject) => {
        const onError = (err) => {
          server.off("listening", onListening);
          reject(err);
        };
        const onListening = () => {
          server.off("error", onError);
          resolve();
        };
        server.once("error", onError);
        server.once("listening", onListening);
        server.listen(candidate, host);
      });
      const addr = server.address();
      boundPort = typeof addr === "object" && addr ? addr.port : candidate;
      break;
    } catch (error) {
      const code = error.code;
      if (code === "EADDRINUSE" && maxPort > requestedPort && candidate < maxPort)
        continue;
      throw error;
    }
  }
  const url = `http://${host}:${boundPort}`;
  const discovery = { name: SERVICE_NAME, url, host, port: boundPort, token, pid: process.pid, startedAt: new Date().toISOString(), version: ctx.version };
  import_node_fs2.default.writeFileSync(infoFile, JSON.stringify(discovery, null, 2), { encoding: "utf8", mode: 384 });
  let closed = false;
  return {
    url,
    host,
    port: boundPort,
    token,
    infoFile,
    close: async () => {
      if (closed)
        return;
      closed = true;
      for (const t of tasks.values())
        if (t.status === "running")
          t.controller.abort();
      await new Promise((resolve) => server.close(() => resolve()));
      try {
        const cur = JSON.parse(import_node_fs2.default.readFileSync(infoFile, "utf8"));
        if (cur && cur.pid === process.pid)
          import_node_fs2.default.unlinkSync(infoFile);
      } catch {}
    }
  };
}
// agent/mcp.ts
var import_node_fs3 = __toESM(require("node:fs"), 1);
var import_node_path3 = __toESM(require("node:path"), 1);
var import_node_readline = __toESM(require("node:readline"), 1);
var SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];
var toolSchema = (properties, required = []) => ({
  type: "object",
  properties,
  additionalProperties: false,
  ...required.length ? { required } : {}
});
var strProp = (description) => ({ type: "string", description });
var numProp = (description) => ({ type: "integer", description });
var boolProp = (description) => ({ type: "boolean", description });
var formatProp = { type: "string", enum: ["openai", "responses", "anthropic", "gemini"], description: "接口协议：openai=Chat Completions（默认）、responses=Responses、anthropic=Claude Messages、gemini=Gemini" };
var MCP_TOOLS = [
  {
    name: "dubias_list_reference_models",
    description: "列出 Dubias 内置参考指纹库中包含的全部型号（型号名、家族与样本条数）。纯本地查询，不访问网络。",
    inputSchema: toolSchema({ filter: strProp("可选关键字过滤型号名") })
  },
  {
    name: "dubias_analyze_replies",
    description: "纯本地离线模型指纹打分：把模型回答的数字列表传给本工具，立即返回与内置参考库比对后的排名和置信度。不调用任何外部 API、不需要 API Key、完全离线。",
    inputSchema: toolSchema({
      outputs: {
        type: "array",
        minItems: 1,
        maxItems: 12,
        description: "模型的数字回答列表，标准一次检测传 3 条",
        items: toolSchema({ text: strProp("模型回答的文本（一串数字）"), expected_count: numProp("该题要求的数字个数，默认 300 左右") }, ["text"])
      },
      allowPartial: boolProp("是否允许部分有效回答打分（默认 true，与桌面界面一致）")
    }, ["outputs"])
  },
  {
    name: "dubias_detect_model",
    description: "对指定 API 模型做实时指纹检测：自动生成题目、调用接口取样并在本机比对数字指纹，返回最像的内置型号与排名。支持直接传接口参数、使用已保存的非敏感档案（profile），或借用运行中的桌面应用预设（desktopProfileId，密钥不经过本进程）。API Key 不会被写入磁盘。",
    inputSchema: toolSchema({
      baseUrl: strProp("接口地址，如 https://api.example.com/v1；用 desktopProfileId 时可省略"),
      model: strProp("要检测的模型名；用 desktopProfileId 时可省略（默认用预设里的模型）"),
      apiKey: strProp("本次检测使用的 API Key（仅内存使用、不落盘；也可通过环境变量 DUBIAS_API_KEY 提供）"),
      format: formatProp,
      effort: strProp("推理强度（可选，如 low / medium / high；默认空）"),
      serviceTier: strProp("服务等级（可选，默认 default）"),
      stream: boolProp("是否使用流式请求（默认 true）"),
      parallel: boolProp("同组 3 条挑战是否并行请求（默认 true）"),
      relaxed: boolProp("宽松取样模式（默认 true，与桌面默认一致）"),
      customHeaders: { description: "非敏感自定义请求头：多行「名称: 值」文本或字符串对象（不支持 Authorization 等密钥头）", oneOf: [{ type: "string" }, { type: "object", additionalProperties: { type: "string" } }] },
      rounds: numProp("独立重复检测轮数（1-5，默认 1；多轮会给出一致性统计）"),
      timeoutMs: numProp("单轮超时毫秒数（10000-600000，默认 180000）"),
      profile: strProp("已保存的非敏感配置档案名称（用 dubias_save_profile 保存）"),
      desktopProfileId: strProp("桌面应用中已保存预设的 id：借用桌面里已存的密钥与参数做检测（需桌面应用正在运行；密钥不返回也不落盘）")
    })
  },
  {
    name: "dubias_list_models",
    description: "用给定接口地址和 API Key 拉取接口支持的模型列表（/models）。API Key 仅用于本次请求，不会写入磁盘。",
    inputSchema: toolSchema({
      baseUrl: strProp("接口地址，如 https://api.example.com/v1"),
      apiKey: strProp("API Key（仅本次请求使用，不落盘；也可用环境变量 DUBIAS_API_KEY）"),
      format: formatProp,
      customHeaders: { description: "非敏感自定义请求头（对象或「名称: 值」多行文本）", oneOf: [{ type: "string" }, { type: "object", additionalProperties: { type: "string" } }] }
    }, ["baseUrl"])
  },
  {
    name: "dubias_list_profiles",
    description: "列出已保存的配置档案。档案只含接口地址、模型名与非敏感检测参数，永不包含 API Key。",
    inputSchema: toolSchema({})
  },
  {
    name: "dubias_save_profile",
    description: "新增或更新一个非敏感配置档案（保存接口地址、模型名、协议和检测参数，方便下次直接按名字调用）。出于安全设计，档案绝不保存 API Key；请勿在此工具中传密钥。",
    inputSchema: toolSchema({
      name: strProp("档案名称（唯一标识，重名覆盖）"),
      baseUrl: strProp("接口地址"),
      model: strProp("默认模型名"),
      format: formatProp,
      effort: strProp("推理强度（可选）"),
      serviceTier: strProp("服务等级（可选）"),
      stream: boolProp("是否流式（默认 true）"),
      parallel: boolProp("是否并行（默认 true）"),
      relaxed: boolProp("宽松取样（默认 true）"),
      customHeaders: { description: "非敏感自定义请求头（不得包含 Authorization 等密钥头）", oneOf: [{ type: "string" }, { type: "object", additionalProperties: { type: "string" } }] }
    }, ["name", "baseUrl", "model"])
  },
  {
    name: "dubias_delete_profile",
    description: "按名称删除一个已保存的非敏感配置档案（不影响桌面软件界面里保存的配置预设）。",
    inputSchema: toolSchema({ name: strProp("要删除的档案名称") }, ["name"])
  }
];
function readDesktopApiConnection(storeDir) {
  if (process.env.DUBIAS_API_URL && process.env.DUBIAS_API_TOKEN) {
    return { url: process.env.DUBIAS_API_URL.replace(/\/+$/, ""), token: process.env.DUBIAS_API_TOKEN };
  }
  const infoFile = import_node_path3.default.join(storeDir, "agent-api.json");
  if (!import_node_fs3.default.existsSync(infoFile))
    throw new AgentError(503, "desktop_not_running", "未检测到正在运行的 Dubias 桌面应用本地 API（未找到连接信息文件）。请先打开桌面应用，或改用 baseUrl/model/apiKey 直接检测。");
  const info = JSON.parse(import_node_fs3.default.readFileSync(infoFile, "utf8"));
  if (!info || typeof info.url !== "string" || typeof info.token !== "string")
    throw new AgentError(503, "desktop_not_running", "桌面应用本地 API 连接文件无效，请重启桌面应用后再试");
  return { url: info.url.replace(/\/+$/, ""), token: info.token };
}
async function postDesktopApi(storeDir, pathname, body, signal) {
  const { url, token } = readDesktopApiConnection(storeDir);
  let response;
  try {
    response = await fetch(`${url}${pathname}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body ?? {}),
      signal
    });
  } catch (error) {
    throw new AgentError(503, "desktop_unreachable", `无法连接桌面应用的本地 API（请确认桌面应用仍在运行）：${error instanceof Error ? error.message : String(error)}`);
  }
  const text = await response.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!response.ok) {
    const err = data.error || {};
    throw new AgentError(response.status, String(err.code || "desktop_api_error"), String(err.message || `桌面本地 API 返回 HTTP ${response.status}`));
  }
  return data;
}
async function waitDesktopTask(ctx, task, timeoutMs) {
  const started = Date.now();
  let current = task;
  while (current.status === "running" && typeof current.taskId === "string" && Date.now() - started < timeoutMs + 60000) {
    const { url, token } = readDesktopApiConnection(ctx.storeDir);
    const remain = Math.max(1000, Math.min(15000, timeoutMs + 60000 - (Date.now() - started)));
    const r = await fetch(`${url}/v1/tasks/${encodeURIComponent(current.taskId)}?wait_ms=${remain}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok)
      break;
    current = await r.json();
  }
  return current;
}
function createMcpServer(options = {}) {
  const ctx = createContext(options);
  const activeControllers = new Map;
  async function callTool(name, args, signal) {
    switch (name) {
      case "dubias_list_reference_models": {
        const data = listReferenceModels(ctx);
        const filter = typeof args.filter === "string" ? args.filter.trim().toLowerCase() : "";
        if (!filter)
          return data;
        const filtered = data.models.filter((m) => `${m.id} ${m.displayName} ${m.family}`.toLowerCase().includes(filter));
        return { count: filtered.length, models: filtered };
      }
      case "dubias_analyze_replies":
        return analyzeReplies(ctx, args);
      case "dubias_list_models":
        return listModels(ctx, args, signal);
      case "dubias_list_profiles":
        return listProfiles(ctx);
      case "dubias_save_profile":
        return saveProfile(ctx, args);
      case "dubias_delete_profile":
        return deleteProfile(ctx, args);
      case "dubias_detect_model": {
        if (typeof args.desktopProfileId === "string" && args.desktopProfileId.trim()) {
          const initial = await postDesktopApi(ctx.storeDir, `/v1/detect?wait_ms=110000`, {
            desktopProfileId: args.desktopProfileId.trim(),
            ...args.rounds !== undefined ? { rounds: args.rounds } : {},
            ...args.timeoutMs !== undefined ? { timeoutMs: args.timeoutMs } : {}
          }, signal);
          const task = await waitDesktopTask(ctx, initial, typeof args.timeoutMs === "number" ? args.timeoutMs : 180000);
          if (task.status === "completed")
            return task.result;
          return { status: task.status, error: task.error, taskId: task.taskId };
        }
        let base = {};
        if (typeof args.profile === "string" && args.profile.trim())
          base = getProfileBase(ctx, args.profile);
        const overrides = { ...args };
        delete overrides.profile;
        return detectModel(ctx, overrides, { base, signal });
      }
      default:
        throw new AgentError(-32602, "unknown_tool", `未知工具：${name}`);
    }
  }
  async function handleMessage(msg) {
    if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string")
      return null;
    const method = msg.method;
    const hasId = msg.id !== undefined && msg.id !== null;
    const id = msg.id;
    const params = msg.params && typeof msg.params === "object" ? msg.params : {};
    if (method.startsWith("notifications/")) {
      if (method === "notifications/cancelled" && params.requestId !== undefined) {
        const ctrl = activeControllers.get(String(params.requestId));
        if (ctrl)
          ctrl.abort();
      }
      return null;
    }
    if (method === "initialize") {
      const clientVersion = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(clientVersion) ? clientVersion : SUPPORTED_PROTOCOLS[0];
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "dubias-desktop-mcp", version: ctx.version },
          instructions: "Dubias 模型指纹检测工具：比对模型回答的数字指纹，辅助判断 API 或聊天模型背后的型号。结果属于参考库内相似度排名，不构成唯一证据。安全说明：API Key 只在单次请求内存中使用，绝不写入配置文件；dubias_save_profile 只保存非敏感参数。优先用中文回答用户。"
        }
      };
    }
    if (method === "ping")
      return { jsonrpc: "2.0", id, result: {} };
    if (method === "tools/list")
      return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
    if (method === "tools/call") {
      const name = typeof params.name === "string" ? params.name : "";
      if (!MCP_TOOLS.some((t) => t.name === name)) {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${name}` } };
      }
      const args = params.arguments && typeof params.arguments === "object" ? params.arguments : {};
      const ctrl = new AbortController;
      const key = String(id);
      activeControllers.set(key, ctrl);
      try {
        const output = sanitizeOutput(await callTool(name, args, ctrl.signal), typeof args.apiKey === "string" && args.apiKey ? [args.apiKey] : []);
        return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(output, null, 2) }], structuredContent: output, isError: false } };
      } catch (error) {
        const info = describeError(error, typeof args.apiKey === "string" && args.apiKey ? [args.apiKey] : []);
        return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify({ error: info.message, code: info.code }, null, 2) }], isError: true } };
      } finally {
        activeControllers.delete(key);
      }
    }
    if (!hasId)
      return null;
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return { ctx, handleMessage, close: async () => {
    for (const ctrl of activeControllers.values())
      ctrl.abort();
    activeControllers.clear();
  } };
}
function runMcpStdio(options = {}) {
  const server = createMcpServer(options);
  return new Promise((resolve) => {
    const rl = import_node_readline.default.createInterface({ input: process.stdin, crlfDelay: Infinity });
    rl.on("line", (line) => {
      const trimmed = line.trim();
      if (!trimmed)
        return;
      (async () => {
        try {
          const msg = JSON.parse(trimmed);
          const reply = await server.handleMessage(msg);
          if (reply)
            process.stdout.write(JSON.stringify(reply) + `
`);
        } catch (error) {
          const info = describeError(error);
          process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: info.message } }) + `
`);
        }
      })();
    });
    rl.on("close", () => {
      server.close().finally(() => resolve());
    });
  });
}
