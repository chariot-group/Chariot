import { jsxs as Y, jsx as d } from "react/jsx-runtime";
import { useRef as st, useState as ct, useCallback as ut, useEffect as lt } from "react";
function W(r) {
  return r < 0 ? -1 : r === 0 ? 0 : 1;
}
function de(r, e, t) {
  return (1 - t) * r + t * e;
}
function ht(r, e, t) {
  return t < r ? r : t > e ? e : t;
}
function $(r, e, t) {
  return t < r ? r : t > e ? e : t;
}
function Ve(r) {
  return r = r % 360, r < 0 && (r = r + 360), r;
}
function j(r) {
  return r = r % 360, r < 0 && (r = r + 360), r;
}
function we(r, e) {
  const t = r[0] * e[0][0] + r[1] * e[0][1] + r[2] * e[0][2], n = r[0] * e[1][0] + r[1] * e[1][1] + r[2] * e[1][2], a = r[0] * e[2][0] + r[1] * e[2][1] + r[2] * e[2][2];
  return [t, n, a];
}
const qe = [
  [0.41233895, 0.35762064, 0.18051042],
  [0.2126, 0.7152, 0.0722],
  [0.01932141, 0.11916382, 0.95034478]
], dt = [
  [
    3.2413774792388685,
    -1.5376652402851851,
    -0.49885366846268053
  ],
  [
    -0.9691452513005321,
    1.8758853451067872,
    0.04156585616912061
  ],
  [
    0.05562093689691305,
    -0.20395524564742123,
    1.0571799111220335
  ]
], Ze = [95.047, 100, 108.883];
function Ie(r, e, t) {
  return (255 << 24 | (r & 255) << 16 | (e & 255) << 8 | t & 255) >>> 0;
}
function _e(r) {
  const e = se(r[0]), t = se(r[1]), n = se(r[2]);
  return Ie(e, t, n);
}
function Le(r) {
  return r >> 16 & 255;
}
function Ee(r) {
  return r >> 8 & 255;
}
function Me(r) {
  return r & 255;
}
function ft(r, e, t) {
  const n = dt, a = n[0][0] * r + n[0][1] * e + n[0][2] * t, o = n[1][0] * r + n[1][1] * e + n[1][2] * t, i = n[2][0] * r + n[2][1] * e + n[2][2] * t, c = se(a), h = se(o), p = se(i);
  return Ie(c, h, p);
}
function pt(r) {
  const e = te(Le(r)), t = te(Ee(r)), n = te(Me(r));
  return we([e, t, n], qe);
}
function mt(r) {
  const e = te(Le(r)), t = te(Ee(r)), n = te(Me(r)), a = qe, o = a[0][0] * e + a[0][1] * t + a[0][2] * n, i = a[1][0] * e + a[1][1] * t + a[1][2] * n, c = a[2][0] * e + a[2][1] * t + a[2][2] * n, h = Ze, p = o / h[0], y = i / h[1], S = c / h[2], b = fe(p), v = fe(y), g = fe(S), m = 116 * v - 16, P = 500 * (b - v), w = 200 * (v - g);
  return [m, P, w];
}
function gt(r) {
  const e = oe(r), t = se(e);
  return Ie(t, t, t);
}
function ze(r) {
  const e = pt(r)[1];
  return 116 * fe(e / 100) - 16;
}
function oe(r) {
  return 100 * bt((r + 16) / 116);
}
function Fe(r) {
  return fe(r / 100) * 116 - 16;
}
function te(r) {
  const e = r / 255;
  return e <= 0.040449936 ? e / 12.92 * 100 : Math.pow((e + 0.055) / 1.055, 2.4) * 100;
}
function se(r) {
  const e = r / 100;
  let t = 0;
  return e <= 31308e-7 ? t = e * 12.92 : t = 1.055 * Math.pow(e, 1 / 2.4) - 0.055, ht(0, 255, Math.round(t * 255));
}
function yt() {
  return Ze;
}
function fe(r) {
  const e = 0.008856451679035631, t = 24389 / 27;
  return r > e ? Math.pow(r, 1 / 3) : (t * r + 16) / 116;
}
function bt(r) {
  const e = 0.008856451679035631, t = 24389 / 27, n = r * r * r;
  return n > e ? n : (116 * r - 16) / t;
}
class G {
  /**
   * Create ViewingConditions from a simple, physically relevant, set of
   * parameters.
   *
   * @param whitePoint White point, measured in the XYZ color space.
   *     default = D65, or sunny day afternoon
   * @param adaptingLuminance The luminance of the adapting field. Informally,
   *     how bright it is in the room where the color is viewed. Can be
   *     calculated from lux by multiplying lux by 0.0586. default = 11.72,
   *     or 200 lux.
   * @param backgroundLstar The lightness of the area surrounding the color.
   *     measured by L* in L*a*b*. default = 50.0
   * @param surround A general description of the lighting surrounding the
   *     color. 0 is pitch dark, like watching a movie in a theater. 1.0 is a
   *     dimly light room, like watching TV at home at night. 2.0 means there
   *     is no difference between the lighting on the color and around it.
   *     default = 2.0
   * @param discountingIlluminant Whether the eye accounts for the tint of the
   *     ambient lighting, such as knowing an apple is still red in green light.
   *     default = false, the eye does not perform this process on
   *       self-luminous objects like displays.
   */
  static make(e = yt(), t = 200 / Math.PI * oe(50) / 100, n = 50, a = 2, o = !1) {
    const i = e, c = i[0] * 0.401288 + i[1] * 0.650173 + i[2] * -0.051461, h = i[0] * -0.250268 + i[1] * 1.204414 + i[2] * 0.045854, p = i[0] * -2079e-6 + i[1] * 0.048952 + i[2] * 0.953127, y = 0.8 + a / 10, S = y >= 0.9 ? de(0.59, 0.69, (y - 0.9) * 10) : de(0.525, 0.59, (y - 0.8) * 10);
    let b = o ? 1 : y * (1 - 1 / 3.6 * Math.exp((-t - 42) / 92));
    b = b > 1 ? 1 : b < 0 ? 0 : b;
    const v = y, g = [
      b * (100 / c) + 1 - b,
      b * (100 / h) + 1 - b,
      b * (100 / p) + 1 - b
    ], m = 1 / (5 * t + 1), P = m * m * m * m, w = 1 - P, D = P * t + 0.1 * w * w * Math.cbrt(5 * t), H = oe(n) / e[1], M = 1.48 + Math.sqrt(H), E = 0.725 / Math.pow(H, 0.2), O = E, I = [
      Math.pow(D * g[0] * c / 100, 0.42),
      Math.pow(D * g[1] * h / 100, 0.42),
      Math.pow(D * g[2] * p / 100, 0.42)
    ], z = [
      400 * I[0] / (I[0] + 27.13),
      400 * I[1] / (I[1] + 27.13),
      400 * I[2] / (I[2] + 27.13)
    ], U = (2 * z[0] + z[1] + 0.05 * z[2]) * E;
    return new G(H, U, E, O, S, v, g, D, Math.pow(D, 0.25), M);
  }
  /**
   * Parameters are intermediate values of the CAM16 conversion process. Their
   * names are shorthand for technical color science terminology, this class
   * would not benefit from documenting them individually. A brief overview
   * is available in the CAM16 specification, and a complete overview requires
   * a color science textbook, such as Fairchild's Color Appearance Models.
   */
  constructor(e, t, n, a, o, i, c, h, p, y) {
    this.n = e, this.aw = t, this.nbb = n, this.ncb = a, this.c = o, this.nc = i, this.rgbD = c, this.fl = h, this.fLRoot = p, this.z = y;
  }
}
G.DEFAULT = G.make();
class X {
  /**
   * All of the CAM16 dimensions can be calculated from 3 of the dimensions, in
   * the following combinations:
   *      -  {j or q} and {c, m, or s} and hue
   *      - jstar, astar, bstar
   * Prefer using a static method that constructs from 3 of those dimensions.
   * This constructor is intended for those methods to use to return all
   * possible dimensions.
   *
   * @param hue
   * @param chroma informally, colorfulness / color intensity. like saturation
   *     in HSL, except perceptually accurate.
   * @param j lightness
   * @param q brightness; ratio of lightness to white point's lightness
   * @param m colorfulness
   * @param s saturation; ratio of chroma to white point's chroma
   * @param jstar CAM16-UCS J coordinate
   * @param astar CAM16-UCS a coordinate
   * @param bstar CAM16-UCS b coordinate
   */
  constructor(e, t, n, a, o, i, c, h, p) {
    this.hue = e, this.chroma = t, this.j = n, this.q = a, this.m = o, this.s = i, this.jstar = c, this.astar = h, this.bstar = p;
  }
  /**
   * CAM16 instances also have coordinates in the CAM16-UCS space, called J*,
   * a*, b*, or jstar, astar, bstar in code. CAM16-UCS is included in the CAM16
   * specification, and is used to measure distances between colors.
   */
  distance(e) {
    const t = this.jstar - e.jstar, n = this.astar - e.astar, a = this.bstar - e.bstar, o = Math.sqrt(t * t + n * n + a * a);
    return 1.41 * Math.pow(o, 0.63);
  }
  /**
   * @param argb ARGB representation of a color.
   * @return CAM16 color, assuming the color was viewed in default viewing
   *     conditions.
   */
  static fromInt(e) {
    return X.fromIntInViewingConditions(e, G.DEFAULT);
  }
  /**
   * @param argb ARGB representation of a color.
   * @param viewingConditions Information about the environment where the color
   *     was observed.
   * @return CAM16 color.
   */
  static fromIntInViewingConditions(e, t) {
    const n = (e & 16711680) >> 16, a = (e & 65280) >> 8, o = e & 255, i = te(n), c = te(a), h = te(o), p = 0.41233895 * i + 0.35762064 * c + 0.18051042 * h, y = 0.2126 * i + 0.7152 * c + 0.0722 * h, S = 0.01932141 * i + 0.11916382 * c + 0.95034478 * h, b = 0.401288 * p + 0.650173 * y - 0.051461 * S, v = -0.250268 * p + 1.204414 * y + 0.045854 * S, g = -2079e-6 * p + 0.048952 * y + 0.953127 * S, m = t.rgbD[0] * b, P = t.rgbD[1] * v, w = t.rgbD[2] * g, D = Math.pow(t.fl * Math.abs(m) / 100, 0.42), H = Math.pow(t.fl * Math.abs(P) / 100, 0.42), M = Math.pow(t.fl * Math.abs(w) / 100, 0.42), E = W(m) * 400 * D / (D + 27.13), O = W(P) * 400 * H / (H + 27.13), I = W(w) * 400 * M / (M + 27.13), z = (11 * E + -12 * O + I) / 11, U = (E + O - 2 * I) / 9, _ = (20 * E + 20 * O + 21 * I) / 20, J = (40 * E + 20 * O + I) / 20, ce = Math.atan2(U, z) * 180 / Math.PI, Z = j(ce), ye = Z * Math.PI / 180, be = J * t.nbb, ne = 100 * Math.pow(be / t.aw, t.c * t.z), Pe = 4 / t.c * Math.sqrt(ne / 100) * (t.aw + 4) * t.fLRoot, Te = Z < 20.14 ? Z + 360 : Z, Ce = 0.25 * (Math.cos(Te * Math.PI / 180 + 2) + 3.8), Ae = 5e4 / 13 * Ce * t.nc * t.ncb * Math.sqrt(z * z + U * U) / (_ + 0.305), ke = Math.pow(Ae, 0.9) * Math.pow(1.64 - Math.pow(0.29, t.n), 0.73), Oe = ke * Math.sqrt(ne / 100), He = Oe * t.fLRoot, nt = 50 * Math.sqrt(ke * t.c / (t.aw + 4)), at = (1 + 100 * 7e-3) * ne / (1 + 7e-3 * ne), Ne = 1 / 0.0228 * Math.log(1 + 0.0228 * He), ot = Ne * Math.cos(ye), it = Ne * Math.sin(ye);
    return new X(Z, Oe, ne, Pe, He, nt, at, ot, it);
  }
  /**
   * @param j CAM16 lightness
   * @param c CAM16 chroma
   * @param h CAM16 hue
   */
  static fromJch(e, t, n) {
    return X.fromJchInViewingConditions(e, t, n, G.DEFAULT);
  }
  /**
   * @param j CAM16 lightness
   * @param c CAM16 chroma
   * @param h CAM16 hue
   * @param viewingConditions Information about the environment where the color
   *     was observed.
   */
  static fromJchInViewingConditions(e, t, n, a) {
    const o = 4 / a.c * Math.sqrt(e / 100) * (a.aw + 4) * a.fLRoot, i = t * a.fLRoot, c = t / Math.sqrt(e / 100), h = 50 * Math.sqrt(c * a.c / (a.aw + 4)), p = n * Math.PI / 180, y = (1 + 100 * 7e-3) * e / (1 + 7e-3 * e), S = 1 / 0.0228 * Math.log(1 + 0.0228 * i), b = S * Math.cos(p), v = S * Math.sin(p);
    return new X(n, t, e, o, i, h, y, b, v);
  }
  /**
   * @param jstar CAM16-UCS lightness.
   * @param astar CAM16-UCS a dimension. Like a* in L*a*b*, it is a Cartesian
   *     coordinate on the Y axis.
   * @param bstar CAM16-UCS b dimension. Like a* in L*a*b*, it is a Cartesian
   *     coordinate on the X axis.
   */
  static fromUcs(e, t, n) {
    return X.fromUcsInViewingConditions(e, t, n, G.DEFAULT);
  }
  /**
   * @param jstar CAM16-UCS lightness.
   * @param astar CAM16-UCS a dimension. Like a* in L*a*b*, it is a Cartesian
   *     coordinate on the Y axis.
   * @param bstar CAM16-UCS b dimension. Like a* in L*a*b*, it is a Cartesian
   *     coordinate on the X axis.
   * @param viewingConditions Information about the environment where the color
   *     was observed.
   */
  static fromUcsInViewingConditions(e, t, n, a) {
    const o = t, i = n, c = Math.sqrt(o * o + i * i), p = (Math.exp(c * 0.0228) - 1) / 0.0228 / a.fLRoot;
    let y = Math.atan2(i, o) * (180 / Math.PI);
    y < 0 && (y += 360);
    const S = e / (1 - (e - 100) * 7e-3);
    return X.fromJchInViewingConditions(S, p, y, a);
  }
  /**
   *  @return ARGB representation of color, assuming the color was viewed in
   *     default viewing conditions, which are near-identical to the default
   *     viewing conditions for sRGB.
   */
  toInt() {
    return this.viewed(G.DEFAULT);
  }
  /**
   * @param viewingConditions Information about the environment where the color
   *     will be viewed.
   * @return ARGB representation of color
   */
  viewed(e) {
    const t = this.chroma === 0 || this.j === 0 ? 0 : this.chroma / Math.sqrt(this.j / 100), n = Math.pow(t / Math.pow(1.64 - Math.pow(0.29, e.n), 0.73), 1 / 0.9), a = this.hue * Math.PI / 180, o = 0.25 * (Math.cos(a + 2) + 3.8), i = e.aw * Math.pow(this.j / 100, 1 / e.c / e.z), c = o * (5e4 / 13) * e.nc * e.ncb, h = i / e.nbb, p = Math.sin(a), y = Math.cos(a), S = 23 * (h + 0.305) * n / (23 * c + 11 * n * y + 108 * n * p), b = S * y, v = S * p, g = (460 * h + 451 * b + 288 * v) / 1403, m = (460 * h - 891 * b - 261 * v) / 1403, P = (460 * h - 220 * b - 6300 * v) / 1403, w = Math.max(0, 27.13 * Math.abs(g) / (400 - Math.abs(g))), D = W(g) * (100 / e.fl) * Math.pow(w, 1 / 0.42), H = Math.max(0, 27.13 * Math.abs(m) / (400 - Math.abs(m))), M = W(m) * (100 / e.fl) * Math.pow(H, 1 / 0.42), E = Math.max(0, 27.13 * Math.abs(P) / (400 - Math.abs(P))), O = W(P) * (100 / e.fl) * Math.pow(E, 1 / 0.42), I = D / e.rgbD[0], z = M / e.rgbD[1], U = O / e.rgbD[2], _ = 1.86206786 * I - 1.01125463 * z + 0.14918677 * U, J = 0.38752654 * I + 0.62144744 * z - 897398e-8 * U, re = -0.0158415 * I - 0.03412294 * z + 1.04996444 * U;
    return ft(_, J, re);
  }
  /// Given color expressed in XYZ and viewed in [viewingConditions], convert to
  /// CAM16.
  static fromXyzInViewingConditions(e, t, n, a) {
    const o = 0.401288 * e + 0.650173 * t - 0.051461 * n, i = -0.250268 * e + 1.204414 * t + 0.045854 * n, c = -2079e-6 * e + 0.048952 * t + 0.953127 * n, h = a.rgbD[0] * o, p = a.rgbD[1] * i, y = a.rgbD[2] * c, S = Math.pow(a.fl * Math.abs(h) / 100, 0.42), b = Math.pow(a.fl * Math.abs(p) / 100, 0.42), v = Math.pow(a.fl * Math.abs(y) / 100, 0.42), g = W(h) * 400 * S / (S + 27.13), m = W(p) * 400 * b / (b + 27.13), P = W(y) * 400 * v / (v + 27.13), w = (11 * g + -12 * m + P) / 11, D = (g + m - 2 * P) / 9, H = (20 * g + 20 * m + 21 * P) / 20, M = (40 * g + 20 * m + P) / 20, O = Math.atan2(D, w) * 180 / Math.PI, I = O < 0 ? O + 360 : O >= 360 ? O - 360 : O, z = I * Math.PI / 180, U = M * a.nbb, _ = 100 * Math.pow(U / a.aw, a.c * a.z), J = 4 / a.c * Math.sqrt(_ / 100) * (a.aw + 4) * a.fLRoot, re = I < 20.14 ? I + 360 : I, ce = 1 / 4 * (Math.cos(re * Math.PI / 180 + 2) + 3.8), ye = 5e4 / 13 * ce * a.nc * a.ncb * Math.sqrt(w * w + D * D) / (H + 0.305), be = Math.pow(ye, 0.9) * Math.pow(1.64 - Math.pow(0.29, a.n), 0.73), ne = be * Math.sqrt(_ / 100), Pe = ne * a.fLRoot, Te = 50 * Math.sqrt(be * a.c / (a.aw + 4)), Ce = (1 + 100 * 7e-3) * _ / (1 + 7e-3 * _), xe = Math.log(1 + 0.0228 * Pe) / 0.0228, Ae = xe * Math.cos(z), ke = xe * Math.sin(z);
    return new X(I, ne, _, J, Pe, Te, Ce, Ae, ke);
  }
  /// XYZ representation of CAM16 seen in [viewingConditions].
  xyzInViewingConditions(e) {
    const t = this.chroma === 0 || this.j === 0 ? 0 : this.chroma / Math.sqrt(this.j / 100), n = Math.pow(t / Math.pow(1.64 - Math.pow(0.29, e.n), 0.73), 1 / 0.9), a = this.hue * Math.PI / 180, o = 0.25 * (Math.cos(a + 2) + 3.8), i = e.aw * Math.pow(this.j / 100, 1 / e.c / e.z), c = o * (5e4 / 13) * e.nc * e.ncb, h = i / e.nbb, p = Math.sin(a), y = Math.cos(a), S = 23 * (h + 0.305) * n / (23 * c + 11 * n * y + 108 * n * p), b = S * y, v = S * p, g = (460 * h + 451 * b + 288 * v) / 1403, m = (460 * h - 891 * b - 261 * v) / 1403, P = (460 * h - 220 * b - 6300 * v) / 1403, w = Math.max(0, 27.13 * Math.abs(g) / (400 - Math.abs(g))), D = W(g) * (100 / e.fl) * Math.pow(w, 1 / 0.42), H = Math.max(0, 27.13 * Math.abs(m) / (400 - Math.abs(m))), M = W(m) * (100 / e.fl) * Math.pow(H, 1 / 0.42), E = Math.max(0, 27.13 * Math.abs(P) / (400 - Math.abs(P))), O = W(P) * (100 / e.fl) * Math.pow(E, 1 / 0.42), I = D / e.rgbD[0], z = M / e.rgbD[1], U = O / e.rgbD[2], _ = 1.86206786 * I - 1.01125463 * z + 0.14918677 * U, J = 0.38752654 * I + 0.62144744 * z - 897398e-8 * U, re = -0.0158415 * I - 0.03412294 * z + 1.04996444 * U;
    return [_, J, re];
  }
}
class x {
  /**
   * Sanitizes a small enough angle in radians.
   *
   * @param angle An angle in radians; must not deviate too much
   * from 0.
   * @return A coterminal angle between 0 and 2pi.
   */
  static sanitizeRadians(e) {
    return (e + Math.PI * 8) % (Math.PI * 2);
  }
  /**
   * Delinearizes an RGB component, returning a floating-point
   * number.
   *
   * @param rgbComponent 0.0 <= rgb_component <= 100.0, represents
   * linear R/G/B channel
   * @return 0.0 <= output <= 255.0, color channel converted to
   * regular RGB space
   */
  static trueDelinearized(e) {
    const t = e / 100;
    let n = 0;
    return t <= 31308e-7 ? n = t * 12.92 : n = 1.055 * Math.pow(t, 1 / 2.4) - 0.055, n * 255;
  }
  static chromaticAdaptation(e) {
    const t = Math.pow(Math.abs(e), 0.42);
    return W(e) * 400 * t / (t + 27.13);
  }
  /**
   * Returns the hue of a linear RGB color in CAM16.
   *
   * @param linrgb The linear RGB coordinates of a color.
   * @return The hue of the color in CAM16, in radians.
   */
  static hueOf(e) {
    const t = we(e, x.SCALED_DISCOUNT_FROM_LINRGB), n = x.chromaticAdaptation(t[0]), a = x.chromaticAdaptation(t[1]), o = x.chromaticAdaptation(t[2]), i = (11 * n + -12 * a + o) / 11, c = (n + a - 2 * o) / 9;
    return Math.atan2(c, i);
  }
  static areInCyclicOrder(e, t, n) {
    const a = x.sanitizeRadians(t - e), o = x.sanitizeRadians(n - e);
    return a < o;
  }
  /**
   * Solves the lerp equation.
   *
   * @param source The starting number.
   * @param mid The number in the middle.
   * @param target The ending number.
   * @return A number t such that lerp(source, target, t) = mid.
   */
  static intercept(e, t, n) {
    return (t - e) / (n - e);
  }
  static lerpPoint(e, t, n) {
    return [
      e[0] + (n[0] - e[0]) * t,
      e[1] + (n[1] - e[1]) * t,
      e[2] + (n[2] - e[2]) * t
    ];
  }
  /**
   * Intersects a segment with a plane.
   *
   * @param source The coordinates of point A.
   * @param coordinate The R-, G-, or B-coordinate of the plane.
   * @param target The coordinates of point B.
   * @param axis The axis the plane is perpendicular with. (0: R, 1:
   * G, 2: B)
   * @return The intersection point of the segment AB with the plane
   * R=coordinate, G=coordinate, or B=coordinate
   */
  static setCoordinate(e, t, n, a) {
    const o = x.intercept(e[a], t, n[a]);
    return x.lerpPoint(e, o, n);
  }
  static isBounded(e) {
    return 0 <= e && e <= 100;
  }
  /**
   * Returns the nth possible vertex of the polygonal intersection.
   *
   * @param y The Y value of the plane.
   * @param n The zero-based index of the point. 0 <= n <= 11.
   * @return The nth possible vertex of the polygonal intersection
   * of the y plane and the RGB cube, in linear RGB coordinates, if
   * it exists. If this possible vertex lies outside of the cube,
   * [-1.0, -1.0, -1.0] is returned.
   */
  static nthVertex(e, t) {
    const n = x.Y_FROM_LINRGB[0], a = x.Y_FROM_LINRGB[1], o = x.Y_FROM_LINRGB[2], i = t % 4 <= 1 ? 0 : 100, c = t % 2 === 0 ? 0 : 100;
    if (t < 4) {
      const h = i, p = c, y = (e - h * a - p * o) / n;
      return x.isBounded(y) ? [y, h, p] : [-1, -1, -1];
    } else if (t < 8) {
      const h = i, p = c, y = (e - p * n - h * o) / a;
      return x.isBounded(y) ? [p, y, h] : [-1, -1, -1];
    } else {
      const h = i, p = c, y = (e - h * n - p * a) / o;
      return x.isBounded(y) ? [h, p, y] : [-1, -1, -1];
    }
  }
  /**
   * Finds the segment containing the desired color.
   *
   * @param y The Y value of the color.
   * @param targetHue The hue of the color.
   * @return A list of two sets of linear RGB coordinates, each
   * corresponding to an endpoint of the segment containing the
   * desired color.
   */
  static bisectToSegment(e, t) {
    let n = [-1, -1, -1], a = n, o = 0, i = 0, c = !1, h = !0;
    for (let p = 0; p < 12; p++) {
      const y = x.nthVertex(e, p);
      if (y[0] < 0)
        continue;
      const S = x.hueOf(y);
      if (!c) {
        n = y, a = y, o = S, i = S, c = !0;
        continue;
      }
      (h || x.areInCyclicOrder(o, S, i)) && (h = !1, x.areInCyclicOrder(o, t, S) ? (a = y, i = S) : (n = y, o = S));
    }
    return [n, a];
  }
  static midpoint(e, t) {
    return [
      (e[0] + t[0]) / 2,
      (e[1] + t[1]) / 2,
      (e[2] + t[2]) / 2
    ];
  }
  static criticalPlaneBelow(e) {
    return Math.floor(e - 0.5);
  }
  static criticalPlaneAbove(e) {
    return Math.ceil(e - 0.5);
  }
  /**
   * Finds a color with the given Y and hue on the boundary of the
   * cube.
   *
   * @param y The Y value of the color.
   * @param targetHue The hue of the color.
   * @return The desired color, in linear RGB coordinates.
   */
  static bisectToLimit(e, t) {
    const n = x.bisectToSegment(e, t);
    let a = n[0], o = x.hueOf(a), i = n[1];
    for (let c = 0; c < 3; c++)
      if (a[c] !== i[c]) {
        let h = -1, p = 255;
        a[c] < i[c] ? (h = x.criticalPlaneBelow(x.trueDelinearized(a[c])), p = x.criticalPlaneAbove(x.trueDelinearized(i[c]))) : (h = x.criticalPlaneAbove(x.trueDelinearized(a[c])), p = x.criticalPlaneBelow(x.trueDelinearized(i[c])));
        for (let y = 0; y < 8 && !(Math.abs(p - h) <= 1); y++) {
          const S = Math.floor((h + p) / 2), b = x.CRITICAL_PLANES[S], v = x.setCoordinate(a, b, i, c), g = x.hueOf(v);
          x.areInCyclicOrder(o, t, g) ? (i = v, p = S) : (a = v, o = g, h = S);
        }
      }
    return x.midpoint(a, i);
  }
  static inverseChromaticAdaptation(e) {
    const t = Math.abs(e), n = Math.max(0, 27.13 * t / (400 - t));
    return W(e) * Math.pow(n, 1 / 0.42);
  }
  /**
   * Finds a color with the given hue, chroma, and Y.
   *
   * @param hueRadians The desired hue in radians.
   * @param chroma The desired chroma.
   * @param y The desired Y.
   * @return The desired color as a hexadecimal integer, if found; 0
   * otherwise.
   */
  static findResultByJ(e, t, n) {
    let a = Math.sqrt(n) * 11;
    const o = G.DEFAULT, i = 1 / Math.pow(1.64 - Math.pow(0.29, o.n), 0.73), h = 0.25 * (Math.cos(e + 2) + 3.8) * (5e4 / 13) * o.nc * o.ncb, p = Math.sin(e), y = Math.cos(e);
    for (let S = 0; S < 5; S++) {
      const b = a / 100, v = t === 0 || a === 0 ? 0 : t / Math.sqrt(b), g = Math.pow(v * i, 1 / 0.9), P = o.aw * Math.pow(b, 1 / o.c / o.z) / o.nbb, w = 23 * (P + 0.305) * g / (23 * h + 11 * g * y + 108 * g * p), D = w * y, H = w * p, M = (460 * P + 451 * D + 288 * H) / 1403, E = (460 * P - 891 * D - 261 * H) / 1403, O = (460 * P - 220 * D - 6300 * H) / 1403, I = x.inverseChromaticAdaptation(M), z = x.inverseChromaticAdaptation(E), U = x.inverseChromaticAdaptation(O), _ = we([I, z, U], x.LINRGB_FROM_SCALED_DISCOUNT);
      if (_[0] < 0 || _[1] < 0 || _[2] < 0)
        return 0;
      const J = x.Y_FROM_LINRGB[0], re = x.Y_FROM_LINRGB[1], ce = x.Y_FROM_LINRGB[2], Z = J * _[0] + re * _[1] + ce * _[2];
      if (Z <= 0)
        return 0;
      if (S === 4 || Math.abs(Z - n) < 2e-3)
        return _[0] > 100.01 || _[1] > 100.01 || _[2] > 100.01 ? 0 : _e(_);
      a = a - (Z - n) * a / (2 * Z);
    }
    return 0;
  }
  /**
   * Finds an sRGB color with the given hue, chroma, and L*, if
   * possible.
   *
   * @param hueDegrees The desired hue, in degrees.
   * @param chroma The desired chroma.
   * @param lstar The desired L*.
   * @return A hexadecimal representing the sRGB color. The color
   * has sufficiently close hue, chroma, and L* to the desired
   * values, if possible; otherwise, the hue and L* will be
   * sufficiently close, and chroma will be maximized.
   */
  static solveToInt(e, t, n) {
    if (t < 1e-4 || n < 1e-4 || n > 99.9999)
      return gt(n);
    e = j(e);
    const a = e / 180 * Math.PI, o = oe(n), i = x.findResultByJ(a, t, o);
    if (i !== 0)
      return i;
    const c = x.bisectToLimit(o, a);
    return _e(c);
  }
  /**
   * Finds an sRGB color with the given hue, chroma, and L*, if
   * possible.
   *
   * @param hueDegrees The desired hue, in degrees.
   * @param chroma The desired chroma.
   * @param lstar The desired L*.
   * @return An CAM16 object representing the sRGB color. The color
   * has sufficiently close hue, chroma, and L* to the desired
   * values, if possible; otherwise, the hue and L* will be
   * sufficiently close, and chroma will be maximized.
   */
  static solveToCam(e, t, n) {
    return X.fromInt(x.solveToInt(e, t, n));
  }
}
x.SCALED_DISCOUNT_FROM_LINRGB = [
  [
    0.001200833568784504,
    0.002389694492170889,
    2795742885861124e-19
  ],
  [
    5891086651375999e-19,
    0.0029785502573438758,
    3270666104008398e-19
  ],
  [
    10146692491640572e-20,
    5364214359186694e-19,
    0.0032979401770712076
  ]
];
x.LINRGB_FROM_SCALED_DISCOUNT = [
  [
    1373.2198709594231,
    -1100.4251190754821,
    -7.278681089101213
  ],
  [
    -271.815969077903,
    559.6580465940733,
    -32.46047482791194
  ],
  [
    1.9622899599665666,
    -57.173814538844006,
    308.7233197812385
  ]
];
x.Y_FROM_LINRGB = [0.2126, 0.7152, 0.0722];
x.CRITICAL_PLANES = [
  0.015176349177441876,
  0.045529047532325624,
  0.07588174588720938,
  0.10623444424209313,
  0.13658714259697685,
  0.16693984095186062,
  0.19729253930674434,
  0.2276452376616281,
  0.2579979360165119,
  0.28835063437139563,
  0.3188300904430532,
  0.350925934958123,
  0.3848314933096426,
  0.42057480301049466,
  0.458183274052838,
  0.4976837250274023,
  0.5391024159806381,
  0.5824650784040898,
  0.6277969426914107,
  0.6751227633498623,
  0.7244668422128921,
  0.775853049866786,
  0.829304845476233,
  0.8848452951698498,
  0.942497089126609,
  1.0022825574869039,
  1.0642236851973577,
  1.1283421258858297,
  1.1946592148522128,
  1.2631959812511864,
  1.3339731595349034,
  1.407011200216447,
  1.4823302800086415,
  1.5599503113873272,
  1.6398909516233677,
  1.7221716113234105,
  1.8068114625156377,
  1.8938294463134073,
  1.9832442801866852,
  2.075074464868551,
  2.1693382909216234,
  2.2660538449872063,
  2.36523901573795,
  2.4669114995532007,
  2.5710888059345764,
  2.6777882626779785,
  2.7870270208169257,
  2.898822059350997,
  3.0131901897720907,
  3.1301480604002863,
  3.2497121605402226,
  3.3718988244681087,
  3.4967242352587946,
  3.624204428461639,
  3.754355295633311,
  3.887192587735158,
  4.022731918402185,
  4.160988767090289,
  4.301978482107941,
  4.445716283538092,
  4.592217266055746,
  4.741496401646282,
  4.893568542229298,
  5.048448422192488,
  5.20615066083972,
  5.3666897647573375,
  5.5300801301023865,
  5.696336044816294,
  5.865471690767354,
  6.037501145825082,
  6.212438385869475,
  6.390297286737924,
  6.571091626112461,
  6.7548350853498045,
  6.941541251256611,
  7.131223617812143,
  7.323895587840543,
  7.5195704746346665,
  7.7182615035334345,
  7.919981813454504,
  8.124744458384042,
  8.332562408825165,
  8.543448553206703,
  8.757415699253682,
  8.974476575321063,
  9.194643831691977,
  9.417930041841839,
  9.644347703669503,
  9.873909240696694,
  10.106627003236781,
  10.342513269534024,
  10.58158024687427,
  10.8238400726681,
  11.069304815507364,
  11.317986476196008,
  11.569896988756009,
  11.825048221409341,
  12.083451977536606,
  12.345119996613247,
  12.610063955123938,
  12.878295467455942,
  13.149826086772048,
  13.42466730586372,
  13.702830557985108,
  13.984327217668513,
  14.269168601521828,
  14.55736596900856,
  14.848930523210871,
  15.143873411576273,
  15.44220572664832,
  15.743938506781891,
  16.04908273684337,
  16.35764934889634,
  16.66964922287304,
  16.985093187232053,
  17.30399201960269,
  17.62635644741625,
  17.95219714852476,
  18.281524751807332,
  18.614349837764564,
  18.95068293910138,
  19.290534541298456,
  19.633915083172692,
  19.98083495742689,
  20.331304511189067,
  20.685334046541502,
  21.042933821039977,
  21.404114048223256,
  21.76888489811322,
  22.137256497705877,
  22.50923893145328,
  22.884842241736916,
  23.264076429332462,
  23.6469514538663,
  24.033477234264016,
  24.42366364919083,
  24.817520537484558,
  25.21505769858089,
  25.61628489293138,
  26.021211842414342,
  26.429848230738664,
  26.842203703840827,
  27.258287870275353,
  27.678110301598522,
  28.10168053274597,
  28.529008062403893,
  28.96010235337422,
  29.39497283293396,
  29.83362889318845,
  30.276079891419332,
  30.722335150426627,
  31.172403958865512,
  31.62629557157785,
  32.08401920991837,
  32.54558406207592,
  33.010999283389665,
  33.4802739966603,
  33.953417292456834,
  34.430438229418264,
  34.911345834551085,
  35.39614910352207,
  35.88485700094671,
  36.37747846067349,
  36.87402238606382,
  37.37449765026789,
  37.87891309649659,
  38.38727753828926,
  38.89959975977785,
  39.41588851594697,
  39.93615253289054,
  40.460400508064545,
  40.98864111053629,
  41.520882981230194,
  42.05713473317016,
  42.597404951718396,
  43.141702194811224,
  43.6900349931913,
  44.24241185063697,
  44.798841244188324,
  45.35933162437017,
  45.92389141541209,
  46.49252901546552,
  47.065252796817916,
  47.64207110610409,
  48.22299226451468,
  48.808024568002054,
  49.3971762874833,
  49.9904556690408,
  50.587870934119984,
  51.189430279724725,
  51.79514187861014,
  52.40501387947288,
  53.0190544071392,
  53.637271562750364,
  54.259673423945976,
  54.88626804504493,
  55.517063457223934,
  56.15206766869424,
  56.79128866487574,
  57.43473440856916,
  58.08241284012621,
  58.734331877617365,
  59.39049941699807,
  60.05092333227251,
  60.715611475655585,
  61.38457167773311,
  62.057811747619894,
  62.7353394731159,
  63.417162620860914,
  64.10328893648692,
  64.79372614476921,
  65.48848194977529,
  66.18756403501224,
  66.89098006357258,
  67.59873767827808,
  68.31084450182222,
  69.02730813691093,
  69.74813616640164,
  70.47333615344107,
  71.20291564160104,
  71.93688215501312,
  72.67524319850172,
  73.41800625771542,
  74.16517879925733,
  74.9167682708136,
  75.67278210128072,
  76.43322770089146,
  77.1981124613393,
  77.96744375590167,
  78.74122893956174,
  79.51947534912904,
  80.30219030335869,
  81.08938110306934,
  81.88105503125999,
  82.67721935322541,
  83.4778813166706,
  84.28304815182372,
  85.09272707154808,
  85.90692527145302,
  86.72564993000343,
  87.54890820862819,
  88.3767072518277,
  89.2090541872801,
  90.04595612594655,
  90.88742016217518,
  91.73345337380438,
  92.58406282226491,
  93.43925555268066,
  94.29903859396902,
  95.16341895893969,
  96.03240364439274,
  96.9059996312159,
  97.78421388448044,
  98.6670533535366,
  99.55452497210776
];
class A {
  static from(e, t, n) {
    return new A(x.solveToInt(e, t, n));
  }
  /**
   * @param argb ARGB representation of a color.
   * @return HCT representation of a color in default viewing conditions
   */
  static fromInt(e) {
    return new A(e);
  }
  toInt() {
    return this.argb;
  }
  /**
   * A number, in degrees, representing ex. red, orange, yellow, etc.
   * Ranges from 0 <= hue < 360.
   */
  get hue() {
    return this.internalHue;
  }
  /**
   * @param newHue 0 <= newHue < 360; invalid values are corrected.
   * Chroma may decrease because chroma has a different maximum for any given
   * hue and tone.
   */
  set hue(e) {
    this.setInternalState(x.solveToInt(e, this.internalChroma, this.internalTone));
  }
  get chroma() {
    return this.internalChroma;
  }
  /**
   * @param newChroma 0 <= newChroma < ?
   * Chroma may decrease because chroma has a different maximum for any given
   * hue and tone.
   */
  set chroma(e) {
    this.setInternalState(x.solveToInt(this.internalHue, e, this.internalTone));
  }
  /** Lightness. Ranges from 0 to 100. */
  get tone() {
    return this.internalTone;
  }
  /**
   * @param newTone 0 <= newTone <= 100; invalid valids are corrected.
   * Chroma may decrease because chroma has a different maximum for any given
   * hue and tone.
   */
  set tone(e) {
    this.setInternalState(x.solveToInt(this.internalHue, this.internalChroma, e));
  }
  /** Sets a property of the Hct object. */
  setValue(e, t) {
    this[e] = t;
  }
  toString() {
    return `HCT(${this.hue.toFixed(0)}, ${this.chroma.toFixed(0)}, ${this.tone.toFixed(0)})`;
  }
  static isBlue(e) {
    return e >= 250 && e < 270;
  }
  static isYellow(e) {
    return e >= 105 && e < 125;
  }
  static isCyan(e) {
    return e >= 170 && e < 207;
  }
  constructor(e) {
    this.argb = e;
    const t = X.fromInt(e);
    this.internalHue = t.hue, this.internalChroma = t.chroma, this.internalTone = ze(e), this.argb = e;
  }
  setInternalState(e) {
    const t = X.fromInt(e);
    this.internalHue = t.hue, this.internalChroma = t.chroma, this.internalTone = ze(e), this.argb = e;
  }
  /**
   * Translates a color into different [ViewingConditions].
   *
   * Colors change appearance. They look different with lights on versus off,
   * the same color, as in hex code, on white looks different when on black.
   * This is called color relativity, most famously explicated by Josef Albers
   * in Interaction of Color.
   *
   * In color science, color appearance models can account for this and
   * calculate the appearance of a color in different settings. HCT is based on
   * CAM16, a color appearance model, and uses it to make these calculations.
   *
   * See [ViewingConditions.make] for parameters affecting color appearance.
   */
  inViewingConditions(e) {
    const n = X.fromInt(this.toInt()).xyzInViewingConditions(e), a = X.fromXyzInViewingConditions(n[0], n[1], n[2], G.make());
    return A.from(a.hue, a.chroma, Fe(n[1]));
  }
}
class N {
  /**
   * Returns a contrast ratio, which ranges from 1 to 21.
   *
   * @param toneA Tone between 0 and 100. Values outside will be clamped.
   * @param toneB Tone between 0 and 100. Values outside will be clamped.
   */
  static ratioOfTones(e, t) {
    return e = $(0, 100, e), t = $(0, 100, t), N.ratioOfYs(oe(e), oe(t));
  }
  static ratioOfYs(e, t) {
    const n = e > t ? e : t, a = n === t ? e : t;
    return (n + 5) / (a + 5);
  }
  /**
   * Returns a tone >= tone parameter that ensures ratio parameter.
   * Return value is between 0 and 100.
   * Returns -1 if ratio cannot be achieved with tone parameter.
   *
   * @param tone Tone return value must contrast with.
   * Range is 0 to 100. Invalid values will result in -1 being returned.
   * @param ratio Contrast ratio of return value and tone.
   * Range is 1 to 21, invalid values have undefined behavior.
   */
  static lighter(e, t) {
    if (e < 0 || e > 100)
      return -1;
    const n = oe(e), a = t * (n + 5) - 5, o = N.ratioOfYs(a, n), i = Math.abs(o - t);
    if (o < t && i > 0.04)
      return -1;
    const c = Fe(a) + 0.4;
    return c < 0 || c > 100 ? -1 : c;
  }
  /**
   * Returns a tone <= tone parameter that ensures ratio parameter.
   * Return value is between 0 and 100.
   * Returns -1 if ratio cannot be achieved with tone parameter.
   *
   * @param tone Tone return value must contrast with.
   * Range is 0 to 100. Invalid values will result in -1 being returned.
   * @param ratio Contrast ratio of return value and tone.
   * Range is 1 to 21, invalid values have undefined behavior.
   */
  static darker(e, t) {
    if (e < 0 || e > 100)
      return -1;
    const n = oe(e), a = (n + 5) / t - 5, o = N.ratioOfYs(n, a), i = Math.abs(o - t);
    if (o < t && i > 0.04)
      return -1;
    const c = Fe(a) - 0.4;
    return c < 0 || c > 100 ? -1 : c;
  }
  /**
   * Returns a tone >= tone parameter that ensures ratio parameter.
   * Return value is between 0 and 100.
   * Returns 100 if ratio cannot be achieved with tone parameter.
   *
   * This method is unsafe because the returned value is guaranteed to be in
   * bounds for tone, i.e. between 0 and 100. However, that value may not reach
   * the ratio with tone. For example, there is no color lighter than T100.
   *
   * @param tone Tone return value must contrast with.
   * Range is 0 to 100. Invalid values will result in 100 being returned.
   * @param ratio Desired contrast ratio of return value and tone parameter.
   * Range is 1 to 21, invalid values have undefined behavior.
   */
  static lighterUnsafe(e, t) {
    const n = N.lighter(e, t);
    return n < 0 ? 100 : n;
  }
  /**
   * Returns a tone >= tone parameter that ensures ratio parameter.
   * Return value is between 0 and 100.
   * Returns 100 if ratio cannot be achieved with tone parameter.
   *
   * This method is unsafe because the returned value is guaranteed to be in
   * bounds for tone, i.e. between 0 and 100. However, that value may not reach
   * the [ratio with [tone]. For example, there is no color darker than T0.
   *
   * @param tone Tone return value must contrast with.
   * Range is 0 to 100. Invalid values will result in 0 being returned.
   * @param ratio Desired contrast ratio of return value and tone parameter.
   * Range is 1 to 21, invalid values have undefined behavior.
   */
  static darkerUnsafe(e, t) {
    const n = N.darker(e, t);
    return n < 0 ? 0 : n;
  }
}
class pe {
  /**
   * Returns true if a color is disliked.
   *
   * @param hct A color to be judged.
   * @return Whether the color is disliked.
   *
   * Disliked is defined as a dark yellow-green that is not neutral.
   */
  static isDisliked(e) {
    const t = Math.round(e.hue) >= 90 && Math.round(e.hue) <= 111, n = Math.round(e.chroma) > 16, a = Math.round(e.tone) < 65;
    return t && n && a;
  }
  /**
   * If a color is disliked, lighten it to make it likable.
   *
   * @param hct A color to be judged.
   * @return A new color if the original color is disliked, or the original
   *   color if it is acceptable.
   */
  static fixIfDisliked(e) {
    return pe.isDisliked(e) ? A.from(e.hue, e.chroma, 70) : e;
  }
}
function Pt(r, e, t) {
  if (r.name !== t.name)
    throw new Error(`Attempting to extend color ${r.name} with color ${t.name} of different name for spec version ${e}.`);
  if (r.isBackground !== t.isBackground)
    throw new Error(`Attempting to extend color ${r.name} as a ${r.isBackground ? "background" : "foreground"} with color ${t.name} as a ${t.isBackground ? "background" : "foreground"} for spec version ${e}.`);
}
function B(r, e, t) {
  return Pt(r, e, t), l.fromPalette({
    name: r.name,
    palette: (n) => n.specVersion === e ? t.palette(n) : r.palette(n),
    tone: (n) => n.specVersion === e ? t.tone(n) : r.tone(n),
    isBackground: r.isBackground,
    chromaMultiplier: (n) => {
      const a = n.specVersion === e ? t.chromaMultiplier : r.chromaMultiplier;
      return a !== void 0 ? a(n) : 1;
    },
    background: (n) => {
      const a = n.specVersion === e ? t.background : r.background;
      return a !== void 0 ? a(n) : void 0;
    },
    secondBackground: (n) => {
      const a = n.specVersion === e ? t.secondBackground : r.secondBackground;
      return a !== void 0 ? a(n) : void 0;
    },
    contrastCurve: (n) => {
      const a = n.specVersion === e ? t.contrastCurve : r.contrastCurve;
      return a !== void 0 ? a(n) : void 0;
    },
    toneDeltaPair: (n) => {
      const a = n.specVersion === e ? t.toneDeltaPair : r.toneDeltaPair;
      return a !== void 0 ? a(n) : void 0;
    }
  });
}
class l {
  /**
   * Create a DynamicColor defined by a TonalPalette and HCT tone.
   *
   * @param args Functions with DynamicScheme as input. Must provide a palette
   *     and tone. May provide a background DynamicColor and ToneDeltaPair.
   */
  static fromPalette(e) {
    return new l(e.name ?? "", e.palette, e.tone ?? l.getInitialToneFromBackground(e.background), e.isBackground ?? !1, e.chromaMultiplier, e.background, e.secondBackground, e.contrastCurve, e.toneDeltaPair);
  }
  static getInitialToneFromBackground(e) {
    return e === void 0 ? (t) => 50 : (t) => e(t) ? e(t).getTone(t) : 50;
  }
  /**
   * The base constructor for DynamicColor.
   *
   * _Strongly_ prefer using one of the convenience constructors. This class is
   * arguably too flexible to ensure it can support any scenario. Functional
   * arguments allow  overriding without risks that come with subclasses.
   *
   * For example, the default behavior of adjust tone at max contrast
   * to be at a 7.0 ratio with its background is principled and
   * matches accessibility guidance. That does not mean it's the desired
   * approach for _every_ design system, and every color pairing,
   * always, in every case.
   *
   * @param name The name of the dynamic color. Defaults to empty.
   * @param palette Function that provides a TonalPalette given DynamicScheme. A
   *     TonalPalette is defined by a hue and chroma, so this replaces the need
   *     to specify hue/chroma. By providing a tonal palette, when contrast
   *     adjustments are made, intended chroma can be preserved.
   * @param tone Function that provides a tone, given a DynamicScheme.
   * @param isBackground Whether this dynamic color is a background, with some
   *     other color as the foreground. Defaults to false.
   * @param chromaMultiplier A factor that multiplies the chroma for this color.
   * @param background The background of the dynamic color (as a function of a
   *     `DynamicScheme`), if it exists.
   * @param secondBackground A second background of the dynamic color (as a
   *     function of a `DynamicScheme`), if it exists.
   * @param contrastCurve A `ContrastCurve` object specifying how its contrast
   *     against its background should behave in various contrast levels
   *     options.
   * @param toneDeltaPair A `ToneDeltaPair` object specifying a tone delta
   *     constraint between two colors. One of them must be the color being
   *     constructed.
   */
  constructor(e, t, n, a, o, i, c, h, p) {
    if (this.name = e, this.palette = t, this.tone = n, this.isBackground = a, this.chromaMultiplier = o, this.background = i, this.secondBackground = c, this.contrastCurve = h, this.toneDeltaPair = p, this.hctCache = /* @__PURE__ */ new Map(), !i && c)
      throw new Error(`Color ${e} has secondBackgrounddefined, but background is not defined.`);
    if (!i && h)
      throw new Error(`Color ${e} has contrastCurvedefined, but background is not defined.`);
    if (i && !h)
      throw new Error(`Color ${e} has backgrounddefined, but contrastCurve is not defined.`);
  }
  /**
   * Returns a deep copy of this DynamicColor.
   */
  clone() {
    return l.fromPalette({
      name: this.name,
      palette: this.palette,
      tone: this.tone,
      isBackground: this.isBackground,
      chromaMultiplier: this.chromaMultiplier,
      background: this.background,
      secondBackground: this.secondBackground,
      contrastCurve: this.contrastCurve,
      toneDeltaPair: this.toneDeltaPair
    });
  }
  /**
   * Clears the cache of HCT values for this color. For testing or debugging
   * purposes.
   */
  clearCache() {
    this.hctCache.clear();
  }
  /**
   * Returns a ARGB integer (i.e. a hex code).
   *
   * @param scheme Defines the conditions of the user interface, for example,
   *     whether or not it is dark mode or light mode, and what the desired
   *     contrast level is.
   */
  getArgb(e) {
    return this.getHct(e).toInt();
  }
  /**
   * Returns a color, expressed in the HCT color space, that this
   * DynamicColor is under the conditions in scheme.
   *
   * @param scheme Defines the conditions of the user interface, for example,
   *     whether or not it is dark mode or light mode, and what the desired
   *     contrast level is.
   */
  getHct(e) {
    const t = this.hctCache.get(e);
    if (t != null)
      return t;
    const n = Ue(e.specVersion).getHct(e, this);
    return this.hctCache.size > 4 && this.hctCache.clear(), this.hctCache.set(e, n), n;
  }
  /**
   * Returns a tone, T in the HCT color space, that this DynamicColor is under
   * the conditions in scheme.
   *
   * @param scheme Defines the conditions of the user interface, for example,
   *     whether or not it is dark mode or light mode, and what the desired
   *     contrast level is.
   */
  getTone(e) {
    return Ue(e.specVersion).getTone(e, this);
  }
  /**
   * Given a background tone, finds a foreground tone, while ensuring they reach
   * a contrast ratio that is as close to [ratio] as possible.
   *
   * @param bgTone Tone in HCT. Range is 0 to 100, undefined behavior when it
   *     falls outside that range.
   * @param ratio The contrast ratio desired between bgTone and the return
   *     value.
   */
  static foregroundTone(e, t) {
    const n = N.lighterUnsafe(e, t), a = N.darkerUnsafe(e, t), o = N.ratioOfTones(n, e), i = N.ratioOfTones(a, e);
    if (l.tonePrefersLightForeground(e)) {
      const h = Math.abs(o - i) < 0.1 && o < t && i < t;
      return o >= t || o >= i || h ? n : a;
    } else
      return i >= t || i >= o ? a : n;
  }
  /**
   * Returns whether [tone] prefers a light foreground.
   *
   * People prefer white foregrounds on ~T60-70. Observed over time, and also
   * by Andrew Somers during research for APCA.
   *
   * T60 used as to create the smallest discontinuity possible when skipping
   * down to T49 in order to ensure light foregrounds.
   * Since `tertiaryContainer` in dark monochrome scheme requires a tone of
   * 60, it should not be adjusted. Therefore, 60 is excluded here.
   */
  static tonePrefersLightForeground(e) {
    return Math.round(e) < 60;
  }
  /**
   * Returns whether [tone] can reach a contrast ratio of 4.5 with a lighter
   * color.
   */
  static toneAllowsLightForeground(e) {
    return Math.round(e) <= 49;
  }
  /**
   * Adjusts a tone such that white has 4.5 contrast, if the tone is
   * reasonably close to supporting it.
   */
  static enableLightForeground(e) {
    return l.tonePrefersLightForeground(e) && !l.toneAllowsLightForeground(e) ? 49 : e;
  }
}
class kt {
  getHct(e, t) {
    const n = t.getTone(e);
    return t.palette(e).getHct(n);
  }
  getTone(e, t) {
    const n = e.contrastLevel < 0, a = t.toneDeltaPair ? t.toneDeltaPair(e) : void 0;
    if (a) {
      const o = a.roleA, i = a.roleB, c = a.delta, h = a.polarity, p = a.stayTogether, y = h === "nearer" || h === "lighter" && !e.isDark || h === "darker" && e.isDark, S = y ? o : i, b = y ? i : o, v = t.name === S.name, g = e.isDark ? 1 : -1;
      let m = S.tone(e), P = b.tone(e);
      if (t.background && S.contrastCurve && b.contrastCurve) {
        const w = t.background(e), D = S.contrastCurve(e), H = b.contrastCurve(e);
        if (w && D && H) {
          const M = w.getTone(e), E = D.get(e.contrastLevel), O = H.get(e.contrastLevel);
          N.ratioOfTones(M, m) < E && (m = l.foregroundTone(M, E)), N.ratioOfTones(M, P) < O && (P = l.foregroundTone(M, O)), n && (m = l.foregroundTone(M, E), P = l.foregroundTone(M, O));
        }
      }
      return (P - m) * g < c && (P = $(0, 100, m + c * g), (P - m) * g >= c || (m = $(0, 100, P - c * g))), 50 <= m && m < 60 ? g > 0 ? (m = 60, P = Math.max(P, m + c * g)) : (m = 49, P = Math.min(P, m + c * g)) : 50 <= P && P < 60 && (p ? g > 0 ? (m = 60, P = Math.max(P, m + c * g)) : (m = 49, P = Math.min(P, m + c * g)) : g > 0 ? P = 60 : P = 49), v ? m : P;
    } else {
      let o = t.tone(e);
      if (t.background == null || t.background(e) === void 0 || t.contrastCurve == null || t.contrastCurve(e) === void 0)
        return o;
      const i = t.background(e).getTone(e), c = t.contrastCurve(e).get(e.contrastLevel);
      if (N.ratioOfTones(i, o) >= c || (o = l.foregroundTone(i, c)), n && (o = l.foregroundTone(i, c)), t.isBackground && 50 <= o && o < 60 && (N.ratioOfTones(49, i) >= c ? o = 49 : o = 60), t.secondBackground == null || t.secondBackground(e) === void 0)
        return o;
      const [h, p] = [t.background, t.secondBackground], [y, S] = [h(e).getTone(e), p(e).getTone(e)], [b, v] = [Math.max(y, S), Math.min(y, S)];
      if (N.ratioOfTones(b, o) >= c && N.ratioOfTones(v, o) >= c)
        return o;
      const g = N.lighter(b, c), m = N.darker(v, c), P = [];
      return g !== -1 && P.push(g), m !== -1 && P.push(m), l.tonePrefersLightForeground(y) || l.tonePrefersLightForeground(S) ? g < 0 ? 100 : g : P.length === 1 ? P[0] : m < 0 ? 0 : m;
    }
  }
}
class St {
  getHct(e, t) {
    const n = t.palette(e), a = t.getTone(e), o = n.hue, i = n.chroma * (t.chromaMultiplier ? t.chromaMultiplier(e) : 1);
    return A.from(o, i, a);
  }
  getTone(e, t) {
    const n = t.toneDeltaPair ? t.toneDeltaPair(e) : void 0;
    if (n) {
      const a = n.roleA, o = n.roleB, i = n.polarity, c = n.constraint, h = i === "darker" || i === "relative_lighter" && e.isDark || i === "relative_darker" && !e.isDark ? -n.delta : n.delta, p = t.name === a.name, y = p ? a : o, S = p ? o : a;
      let b = y.tone(e), v = S.getTone(e);
      const g = h * (p ? 1 : -1);
      if (c === "exact" ? b = $(0, 100, v + g) : c === "nearer" ? g > 0 ? b = $(0, 100, $(v, v + g, b)) : b = $(0, 100, $(v + g, v, b)) : c === "farther" && (g > 0 ? b = $(v + g, 100, b) : b = $(0, v + g, b)), t.background && t.contrastCurve) {
        const m = t.background(e), P = t.contrastCurve(e);
        if (m && P) {
          const w = m.getTone(e), D = P.get(e.contrastLevel);
          b = N.ratioOfTones(w, b) >= D && e.contrastLevel >= 0 ? b : l.foregroundTone(w, D);
        }
      }
      return t.isBackground && !t.name.endsWith("_fixed_dim") && (b >= 57 ? b = $(65, 100, b) : b = $(0, 49, b)), b;
    } else {
      let a = t.tone(e);
      if (t.background == null || t.background(e) === void 0 || t.contrastCurve == null || t.contrastCurve(e) === void 0)
        return a;
      const o = t.background(e).getTone(e), i = t.contrastCurve(e).get(e.contrastLevel);
      if (a = N.ratioOfTones(o, a) >= i && e.contrastLevel >= 0 ? a : l.foregroundTone(o, i), t.isBackground && !t.name.endsWith("_fixed_dim") && (a >= 57 ? a = $(65, 100, a) : a = $(0, 49, a)), t.secondBackground == null || t.secondBackground(e) === void 0)
        return a;
      const [c, h] = [t.background, t.secondBackground], [p, y] = [c(e).getTone(e), h(e).getTone(e)], [S, b] = [Math.max(p, y), Math.min(p, y)];
      if (N.ratioOfTones(S, a) >= i && N.ratioOfTones(b, a) >= i)
        return a;
      const v = N.lighter(S, i), g = N.darker(b, i), m = [];
      return v !== -1 && m.push(v), g !== -1 && m.push(g), l.tonePrefersLightForeground(p) || l.tonePrefersLightForeground(y) ? v < 0 ? 100 : v : m.length === 1 ? m[0] : g < 0 ? 0 : g;
    }
  }
}
const vt = new kt(), Tt = new St();
function Ue(r) {
  return r === "2025" ? Tt : vt;
}
class k {
  /**
   * @param argb ARGB representation of a color
   * @return Tones matching that color's hue and chroma.
   */
  static fromInt(e) {
    const t = A.fromInt(e);
    return k.fromHct(t);
  }
  /**
   * @param hct Hct
   * @return Tones matching that color's hue and chroma.
   */
  static fromHct(e) {
    return new k(e.hue, e.chroma, e);
  }
  /**
   * @param hue HCT hue
   * @param chroma HCT chroma
   * @return Tones matching hue and chroma.
   */
  static fromHueAndChroma(e, t) {
    const n = new Ct(e, t).create();
    return new k(e, t, n);
  }
  constructor(e, t, n) {
    this.hue = e, this.chroma = t, this.keyColor = n, this.cache = /* @__PURE__ */ new Map();
  }
  /**
   * @param tone HCT tone, measured from 0 to 100.
   * @return ARGB representation of a color with that tone.
   */
  tone(e) {
    let t = this.cache.get(e);
    return t === void 0 && (e == 99 && A.isYellow(this.hue) ? t = this.averageArgb(this.tone(98), this.tone(100)) : t = A.from(this.hue, this.chroma, e).toInt(), this.cache.set(e, t)), t;
  }
  /**
   * @param tone HCT tone.
   * @return HCT representation of a color with that tone.
   */
  getHct(e) {
    return A.fromInt(this.tone(e));
  }
  averageArgb(e, t) {
    const n = e >>> 16 & 255, a = e >>> 8 & 255, o = e & 255, i = t >>> 16 & 255, c = t >>> 8 & 255, h = t & 255, p = Math.round((n + i) / 2), y = Math.round((a + c) / 2), S = Math.round((o + h) / 2);
    return (255 << 24 | (p & 255) << 16 | (y & 255) << 8 | S & 255) >>> 0;
  }
}
class Ct {
  constructor(e, t) {
    this.hue = e, this.requestedChroma = t, this.chromaCache = /* @__PURE__ */ new Map(), this.maxChromaValue = 200;
  }
  /**
   * Creates a key color from a [hue] and a [chroma].
   * The key color is the first tone, starting from T50, matching the given hue
   * and chroma.
   *
   * @return Key color [Hct]
   */
  create() {
    let a = 0, o = 100;
    for (; a < o; ) {
      const i = Math.floor((a + o) / 2), c = this.maxChroma(i) < this.maxChroma(i + 1);
      if (this.maxChroma(i) >= this.requestedChroma - 0.01)
        if (Math.abs(a - 50) < Math.abs(o - 50))
          o = i;
        else {
          if (a === i)
            return A.from(this.hue, this.requestedChroma, a);
          a = i;
        }
      else
        c ? a = i + 1 : o = i;
    }
    return A.from(this.hue, this.requestedChroma, a);
  }
  // Find the maximum chroma for a given tone
  maxChroma(e) {
    if (this.chromaCache.has(e))
      return this.chromaCache.get(e);
    const t = A.from(this.hue, this.maxChromaValue, e).chroma;
    return this.chromaCache.set(e, t), t;
  }
}
class he {
  constructor(e) {
    this.input = e, this.hctsByTempCache = [], this.hctsByHueCache = [], this.tempsByHctCache = /* @__PURE__ */ new Map(), this.inputRelativeTemperatureCache = -1, this.complementCache = null;
  }
  get hctsByTemp() {
    if (this.hctsByTempCache.length > 0)
      return this.hctsByTempCache;
    const e = this.hctsByHue.concat([this.input]), t = this.tempsByHct;
    return e.sort((n, a) => t.get(n) - t.get(a)), this.hctsByTempCache = e, e;
  }
  get warmest() {
    return this.hctsByTemp[this.hctsByTemp.length - 1];
  }
  get coldest() {
    return this.hctsByTemp[0];
  }
  /**
   * A set of colors with differing hues, equidistant in temperature.
   *
   * In art, this is usually described as a set of 5 colors on a color wheel
   * divided into 12 sections. This method allows provision of either of those
   * values.
   *
   * Behavior is undefined when [count] or [divisions] is 0.
   * When divisions < count, colors repeat.
   *
   * [count] The number of colors to return, includes the input color.
   * [divisions] The number of divisions on the color wheel.
   */
  analogous(e = 5, t = 12) {
    const n = Math.round(this.input.hue), a = this.hctsByHue[n];
    let o = this.relativeTemperature(a);
    const i = [a];
    let c = 0;
    for (let g = 0; g < 360; g++) {
      const m = Ve(n + g), P = this.hctsByHue[m], w = this.relativeTemperature(P), D = Math.abs(w - o);
      o = w, c += D;
    }
    let h = 1;
    const p = c / t;
    let y = 0;
    for (o = this.relativeTemperature(a); i.length < t; ) {
      const g = Ve(n + h), m = this.hctsByHue[g], P = this.relativeTemperature(m), w = Math.abs(P - o);
      y += w;
      const D = i.length * p;
      let H = y >= D, M = 1;
      for (; H && i.length < t; ) {
        i.push(m);
        const E = (i.length + M) * p;
        H = y >= E, M++;
      }
      if (o = P, h++, h > 360) {
        for (; i.length < t; )
          i.push(m);
        break;
      }
    }
    const S = [this.input], b = Math.floor((e - 1) / 2);
    for (let g = 1; g < b + 1; g++) {
      let m = 0 - g;
      for (; m < 0; )
        m = i.length + m;
      m >= i.length && (m = m % i.length), S.splice(0, 0, i[m]);
    }
    const v = e - b - 1;
    for (let g = 1; g < v + 1; g++) {
      let m = g;
      for (; m < 0; )
        m = i.length + m;
      m >= i.length && (m = m % i.length), S.push(i[m]);
    }
    return S;
  }
  /**
   * A color that complements the input color aesthetically.
   *
   * In art, this is usually described as being across the color wheel.
   * History of this shows intent as a color that is just as cool-warm as the
   * input color is warm-cool.
   */
  get complement() {
    if (this.complementCache != null)
      return this.complementCache;
    const e = this.coldest.hue, t = this.tempsByHct.get(this.coldest), n = this.warmest.hue, o = this.tempsByHct.get(this.warmest) - t, i = he.isBetween(this.input.hue, e, n), c = i ? n : e, h = i ? e : n, p = 1;
    let y = 1e3, S = this.hctsByHue[Math.round(this.input.hue)];
    const b = 1 - this.inputRelativeTemperature;
    for (let v = 0; v <= 360; v += 1) {
      const g = j(c + p * v);
      if (!he.isBetween(g, c, h))
        continue;
      const m = this.hctsByHue[Math.round(g)], P = (this.tempsByHct.get(m) - t) / o, w = Math.abs(b - P);
      w < y && (y = w, S = m);
    }
    return this.complementCache = S, this.complementCache;
  }
  /**
   * Temperature relative to all colors with the same chroma and tone.
   * Value on a scale from 0 to 1.
   */
  relativeTemperature(e) {
    const t = this.tempsByHct.get(this.warmest) - this.tempsByHct.get(this.coldest), n = this.tempsByHct.get(e) - this.tempsByHct.get(this.coldest);
    return t === 0 ? 0.5 : n / t;
  }
  /** Relative temperature of the input color. See [relativeTemperature]. */
  get inputRelativeTemperature() {
    return this.inputRelativeTemperatureCache >= 0 ? this.inputRelativeTemperatureCache : (this.inputRelativeTemperatureCache = this.relativeTemperature(this.input), this.inputRelativeTemperatureCache);
  }
  /** A Map with keys of HCTs in [hctsByTemp], values of raw temperature. */
  get tempsByHct() {
    if (this.tempsByHctCache.size > 0)
      return this.tempsByHctCache;
    const e = this.hctsByHue.concat([this.input]), t = /* @__PURE__ */ new Map();
    for (const n of e)
      t.set(n, he.rawTemperature(n));
    return this.tempsByHctCache = t, t;
  }
  /**
   * HCTs for all hues, with the same chroma/tone as the input.
   * Sorted ascending, hue 0 to 360.
   */
  get hctsByHue() {
    if (this.hctsByHueCache.length > 0)
      return this.hctsByHueCache;
    const e = [];
    for (let t = 0; t <= 360; t += 1) {
      const n = A.from(t, this.input.chroma, this.input.tone);
      e.push(n);
    }
    return this.hctsByHueCache = e, this.hctsByHueCache;
  }
  /** Determines if an angle is between two other angles, rotating clockwise. */
  static isBetween(e, t, n) {
    return t < n ? t <= e && e <= n : t <= e || e <= n;
  }
  /**
   * Value representing cool-warm factor of a color.
   * Values below 0 are considered cool, above, warm.
   *
   * Color science has researched emotion and harmony, which art uses to select
   * colors. Warm-cool is the foundation of analogous and complementary colors.
   * See:
   * - Li-Chen Ou's Chapter 19 in Handbook of Color Psychology (2015).
   * - Josef Albers' Interaction of Color chapters 19 and 21.
   *
   * Implementation of Ou, Woodcock and Wright's algorithm, which uses
   * L*a*b* / LCH color space.
   * Return value has these properties:
   * - Values below 0 are cool, above 0 are warm.
   * - Lower bound: -0.52 - (chroma ^ 1.07 / 20). L*a*b* chroma is infinite.
   *   Assuming max of 130 chroma, -9.66.
   * - Upper bound: -0.52 + (chroma ^ 1.07 / 20). L*a*b* chroma is infinite.
   *   Assuming max of 130 chroma, 8.61.
   */
  static rawTemperature(e) {
    const t = mt(e.toInt()), n = j(Math.atan2(t[2], t[1]) * 180 / Math.PI), a = Math.sqrt(t[1] * t[1] + t[2] * t[2]);
    return -0.5 + 0.02 * Math.pow(a, 1.07) * Math.cos(j(n - 50) * Math.PI / 180);
  }
}
class T {
  /**
   * Creates a `ContrastCurve` object.
   *
   * @param low Value for contrast level -1.0
   * @param normal Value for contrast level 0.0
   * @param medium Value for contrast level 0.5
   * @param high Value for contrast level 1.0
   */
  constructor(e, t, n, a) {
    this.low = e, this.normal = t, this.medium = n, this.high = a;
  }
  /**
   * Returns the value at a given contrast level.
   *
   * @param contrastLevel The contrast level. 0.0 is the default (normal); -1.0
   *     is the lowest; 1.0 is the highest.
   * @return The value. For contrast ratios, a number between 1.0 and 21.0.
   */
  get(e) {
    return e <= -1 ? this.low : e < 0 ? de(this.low, this.normal, (e - -1) / 1) : e < 0.5 ? de(this.normal, this.medium, (e - 0) / 0.5) : e < 1 ? de(this.medium, this.high, (e - 0.5) / 0.5) : this.high;
  }
}
class L {
  /**
   * Documents a constraint in tone distance between two DynamicColors.
   *
   * The polarity is an adjective that describes "A", compared to "B".
   *
   * For instance, ToneDeltaPair(A, B, 15, 'darker', 'exact') states that
   * A's tone should be exactly 15 darker than B's.
   *
   * 'relative_darker' and 'relative_lighter' describes the tone adjustment
   * relative to the surface color trend (white in light mode; black in dark
   * mode). For instance, ToneDeltaPair(A, B, 10, 'relative_lighter',
   * 'farther') states that A should be at least 10 lighter than B in light
   * mode, and at least 10 darker than B in dark mode.
   *
   * @param roleA The first role in a pair.
   * @param roleB The second role in a pair.
   * @param delta Required difference between tones. Absolute value, negative
   * values have undefined behavior.
   * @param polarity The relative relation between tones of roleA and roleB,
   * as described above.
   * @param constraint How to fulfill the tone delta pair constraint.
   * @param stayTogether Whether these two roles should stay on the same side
   * of the "awkward zone" (T50-59). This is necessary for certain cases where
   * one role has two backgrounds.
   */
  constructor(e, t, n, a, o, i) {
    this.roleA = e, this.roleB = t, this.delta = n, this.polarity = a, this.stayTogether = o, this.constraint = i, this.constraint = i ?? "exact";
  }
}
var u;
(function(r) {
  r[r.MONOCHROME = 0] = "MONOCHROME", r[r.NEUTRAL = 1] = "NEUTRAL", r[r.TONAL_SPOT = 2] = "TONAL_SPOT", r[r.VIBRANT = 3] = "VIBRANT", r[r.EXPRESSIVE = 4] = "EXPRESSIVE", r[r.FIDELITY = 5] = "FIDELITY", r[r.CONTENT = 6] = "CONTENT", r[r.RAINBOW = 7] = "RAINBOW", r[r.FRUIT_SALAD = 8] = "FRUIT_SALAD";
})(u || (u = {}));
function ue(r) {
  return r.variant === u.FIDELITY || r.variant === u.CONTENT;
}
function V(r) {
  return r.variant === u.MONOCHROME;
}
function xt(r, e, t, n) {
  let a = t, o = A.from(r, e, t);
  if (o.chroma < e) {
    let i = o.chroma;
    for (; o.chroma < e; ) {
      a += n ? -1 : 1;
      const c = A.from(r, e, a);
      if (i > c.chroma || Math.abs(c.chroma - e) < 0.4)
        break;
      const h = Math.abs(c.chroma - e), p = Math.abs(o.chroma - e);
      h < p && (o = c), i = Math.max(i, c.chroma);
    }
  }
  return a;
}
class At {
  ////////////////////////////////////////////////////////////////
  // Main Palettes                                              //
  ////////////////////////////////////////////////////////////////
  primaryPaletteKeyColor() {
    return l.fromPalette({
      name: "primary_palette_key_color",
      palette: (e) => e.primaryPalette,
      tone: (e) => e.primaryPalette.keyColor.tone
    });
  }
  secondaryPaletteKeyColor() {
    return l.fromPalette({
      name: "secondary_palette_key_color",
      palette: (e) => e.secondaryPalette,
      tone: (e) => e.secondaryPalette.keyColor.tone
    });
  }
  tertiaryPaletteKeyColor() {
    return l.fromPalette({
      name: "tertiary_palette_key_color",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => e.tertiaryPalette.keyColor.tone
    });
  }
  neutralPaletteKeyColor() {
    return l.fromPalette({
      name: "neutral_palette_key_color",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.neutralPalette.keyColor.tone
    });
  }
  neutralVariantPaletteKeyColor() {
    return l.fromPalette({
      name: "neutral_variant_palette_key_color",
      palette: (e) => e.neutralVariantPalette,
      tone: (e) => e.neutralVariantPalette.keyColor.tone
    });
  }
  errorPaletteKeyColor() {
    return l.fromPalette({
      name: "error_palette_key_color",
      palette: (e) => e.errorPalette,
      tone: (e) => e.errorPalette.keyColor.tone
    });
  }
  ////////////////////////////////////////////////////////////////
  // Surfaces [S]                                               //
  ////////////////////////////////////////////////////////////////
  background() {
    return l.fromPalette({
      name: "background",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 6 : 98,
      isBackground: !0
    });
  }
  onBackground() {
    return l.fromPalette({
      name: "on_background",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 90 : 10,
      background: (e) => this.background(),
      contrastCurve: (e) => new T(3, 3, 4.5, 7)
    });
  }
  surface() {
    return l.fromPalette({
      name: "surface",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 6 : 98,
      isBackground: !0
    });
  }
  surfaceDim() {
    return l.fromPalette({
      name: "surface_dim",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 6 : new T(87, 87, 80, 75).get(e.contrastLevel),
      isBackground: !0
    });
  }
  surfaceBright() {
    return l.fromPalette({
      name: "surface_bright",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? new T(24, 24, 29, 34).get(e.contrastLevel) : 98,
      isBackground: !0
    });
  }
  surfaceContainerLowest() {
    return l.fromPalette({
      name: "surface_container_lowest",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? new T(4, 4, 2, 0).get(e.contrastLevel) : 100,
      isBackground: !0
    });
  }
  surfaceContainerLow() {
    return l.fromPalette({
      name: "surface_container_low",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? new T(10, 10, 11, 12).get(e.contrastLevel) : new T(96, 96, 96, 95).get(e.contrastLevel),
      isBackground: !0
    });
  }
  surfaceContainer() {
    return l.fromPalette({
      name: "surface_container",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? new T(12, 12, 16, 20).get(e.contrastLevel) : new T(94, 94, 92, 90).get(e.contrastLevel),
      isBackground: !0
    });
  }
  surfaceContainerHigh() {
    return l.fromPalette({
      name: "surface_container_high",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? new T(17, 17, 21, 25).get(e.contrastLevel) : new T(92, 92, 88, 85).get(e.contrastLevel),
      isBackground: !0
    });
  }
  surfaceContainerHighest() {
    return l.fromPalette({
      name: "surface_container_highest",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? new T(22, 22, 26, 30).get(e.contrastLevel) : new T(90, 90, 84, 80).get(e.contrastLevel),
      isBackground: !0
    });
  }
  onSurface() {
    return l.fromPalette({
      name: "on_surface",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 90 : 10,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  surfaceVariant() {
    return l.fromPalette({
      name: "surface_variant",
      palette: (e) => e.neutralVariantPalette,
      tone: (e) => e.isDark ? 30 : 90,
      isBackground: !0
    });
  }
  onSurfaceVariant() {
    return l.fromPalette({
      name: "on_surface_variant",
      palette: (e) => e.neutralVariantPalette,
      tone: (e) => e.isDark ? 80 : 30,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  inverseSurface() {
    return l.fromPalette({
      name: "inverse_surface",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 90 : 20,
      isBackground: !0
    });
  }
  inverseOnSurface() {
    return l.fromPalette({
      name: "inverse_on_surface",
      palette: (e) => e.neutralPalette,
      tone: (e) => e.isDark ? 20 : 95,
      background: (e) => this.inverseSurface(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  outline() {
    return l.fromPalette({
      name: "outline",
      palette: (e) => e.neutralVariantPalette,
      tone: (e) => e.isDark ? 60 : 50,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1.5, 3, 4.5, 7)
    });
  }
  outlineVariant() {
    return l.fromPalette({
      name: "outline_variant",
      palette: (e) => e.neutralVariantPalette,
      tone: (e) => e.isDark ? 30 : 80,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5)
    });
  }
  shadow() {
    return l.fromPalette({
      name: "shadow",
      palette: (e) => e.neutralPalette,
      tone: (e) => 0
    });
  }
  scrim() {
    return l.fromPalette({
      name: "scrim",
      palette: (e) => e.neutralPalette,
      tone: (e) => 0
    });
  }
  surfaceTint() {
    return l.fromPalette({
      name: "surface_tint",
      palette: (e) => e.primaryPalette,
      tone: (e) => e.isDark ? 80 : 40,
      isBackground: !0
    });
  }
  ////////////////////////////////////////////////////////////////
  // Primary [P].                                               //
  ////////////////////////////////////////////////////////////////
  primary() {
    return l.fromPalette({
      name: "primary",
      palette: (e) => e.primaryPalette,
      tone: (e) => V(e) ? e.isDark ? 100 : 0 : e.isDark ? 80 : 40,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(3, 4.5, 7, 7),
      toneDeltaPair: (e) => new L(this.primaryContainer(), this.primary(), 10, "nearer", !1)
    });
  }
  primaryDim() {
  }
  onPrimary() {
    return l.fromPalette({
      name: "on_primary",
      palette: (e) => e.primaryPalette,
      tone: (e) => V(e) ? e.isDark ? 10 : 90 : e.isDark ? 20 : 100,
      background: (e) => this.primary(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  primaryContainer() {
    return l.fromPalette({
      name: "primary_container",
      palette: (e) => e.primaryPalette,
      tone: (e) => ue(e) ? e.sourceColorHct.tone : V(e) ? e.isDark ? 85 : 25 : e.isDark ? 30 : 90,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.primaryContainer(), this.primary(), 10, "nearer", !1)
    });
  }
  onPrimaryContainer() {
    return l.fromPalette({
      name: "on_primary_container",
      palette: (e) => e.primaryPalette,
      tone: (e) => ue(e) ? l.foregroundTone(this.primaryContainer().tone(e), 4.5) : V(e) ? e.isDark ? 0 : 100 : e.isDark ? 90 : 30,
      background: (e) => this.primaryContainer(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  inversePrimary() {
    return l.fromPalette({
      name: "inverse_primary",
      palette: (e) => e.primaryPalette,
      tone: (e) => e.isDark ? 40 : 80,
      background: (e) => this.inverseSurface(),
      contrastCurve: (e) => new T(3, 4.5, 7, 7)
    });
  }
  /////////////////////////////////////////////////////////////////
  // Secondary [Q].                                              //
  /////////////////////////////////////////////////////////////////
  secondary() {
    return l.fromPalette({
      name: "secondary",
      palette: (e) => e.secondaryPalette,
      tone: (e) => e.isDark ? 80 : 40,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(3, 4.5, 7, 7),
      toneDeltaPair: (e) => new L(this.secondaryContainer(), this.secondary(), 10, "nearer", !1)
    });
  }
  secondaryDim() {
  }
  onSecondary() {
    return l.fromPalette({
      name: "on_secondary",
      palette: (e) => e.secondaryPalette,
      tone: (e) => V(e) ? e.isDark ? 10 : 100 : e.isDark ? 20 : 100,
      background: (e) => this.secondary(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  secondaryContainer() {
    return l.fromPalette({
      name: "secondary_container",
      palette: (e) => e.secondaryPalette,
      tone: (e) => {
        const t = e.isDark ? 30 : 90;
        return V(e) ? e.isDark ? 30 : 85 : ue(e) ? xt(e.secondaryPalette.hue, e.secondaryPalette.chroma, t, !e.isDark) : t;
      },
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.secondaryContainer(), this.secondary(), 10, "nearer", !1)
    });
  }
  onSecondaryContainer() {
    return l.fromPalette({
      name: "on_secondary_container",
      palette: (e) => e.secondaryPalette,
      tone: (e) => V(e) ? e.isDark ? 90 : 10 : ue(e) ? l.foregroundTone(this.secondaryContainer().tone(e), 4.5) : e.isDark ? 90 : 30,
      background: (e) => this.secondaryContainer(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  /////////////////////////////////////////////////////////////////
  // Tertiary [T].                                               //
  /////////////////////////////////////////////////////////////////
  tertiary() {
    return l.fromPalette({
      name: "tertiary",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? e.isDark ? 90 : 25 : e.isDark ? 80 : 40,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(3, 4.5, 7, 7),
      toneDeltaPair: (e) => new L(this.tertiaryContainer(), this.tertiary(), 10, "nearer", !1)
    });
  }
  tertiaryDim() {
  }
  onTertiary() {
    return l.fromPalette({
      name: "on_tertiary",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? e.isDark ? 10 : 90 : e.isDark ? 20 : 100,
      background: (e) => this.tertiary(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  tertiaryContainer() {
    return l.fromPalette({
      name: "tertiary_container",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => {
        if (V(e))
          return e.isDark ? 60 : 49;
        if (!ue(e))
          return e.isDark ? 30 : 90;
        const t = e.tertiaryPalette.getHct(e.sourceColorHct.tone);
        return pe.fixIfDisliked(t).tone;
      },
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.tertiaryContainer(), this.tertiary(), 10, "nearer", !1)
    });
  }
  onTertiaryContainer() {
    return l.fromPalette({
      name: "on_tertiary_container",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? e.isDark ? 0 : 100 : ue(e) ? l.foregroundTone(this.tertiaryContainer().tone(e), 4.5) : e.isDark ? 90 : 30,
      background: (e) => this.tertiaryContainer(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  //////////////////////////////////////////////////////////////////
  // Error [E].                                                   //
  //////////////////////////////////////////////////////////////////
  error() {
    return l.fromPalette({
      name: "error",
      palette: (e) => e.errorPalette,
      tone: (e) => e.isDark ? 80 : 40,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(3, 4.5, 7, 7),
      toneDeltaPair: (e) => new L(this.errorContainer(), this.error(), 10, "nearer", !1)
    });
  }
  errorDim() {
  }
  onError() {
    return l.fromPalette({
      name: "on_error",
      palette: (e) => e.errorPalette,
      tone: (e) => e.isDark ? 20 : 100,
      background: (e) => this.error(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  errorContainer() {
    return l.fromPalette({
      name: "error_container",
      palette: (e) => e.errorPalette,
      tone: (e) => e.isDark ? 30 : 90,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.errorContainer(), this.error(), 10, "nearer", !1)
    });
  }
  onErrorContainer() {
    return l.fromPalette({
      name: "on_error_container",
      palette: (e) => e.errorPalette,
      tone: (e) => V(e) ? e.isDark ? 90 : 10 : e.isDark ? 90 : 30,
      background: (e) => this.errorContainer(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  //////////////////////////////////////////////////////////////////
  // Primary Fixed [PF]                                           //
  //////////////////////////////////////////////////////////////////
  primaryFixed() {
    return l.fromPalette({
      name: "primary_fixed",
      palette: (e) => e.primaryPalette,
      tone: (e) => V(e) ? 40 : 90,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.primaryFixed(), this.primaryFixedDim(), 10, "lighter", !0)
    });
  }
  primaryFixedDim() {
    return l.fromPalette({
      name: "primary_fixed_dim",
      palette: (e) => e.primaryPalette,
      tone: (e) => V(e) ? 30 : 80,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.primaryFixed(), this.primaryFixedDim(), 10, "lighter", !0)
    });
  }
  onPrimaryFixed() {
    return l.fromPalette({
      name: "on_primary_fixed",
      palette: (e) => e.primaryPalette,
      tone: (e) => V(e) ? 100 : 10,
      background: (e) => this.primaryFixedDim(),
      secondBackground: (e) => this.primaryFixed(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  onPrimaryFixedVariant() {
    return l.fromPalette({
      name: "on_primary_fixed_variant",
      palette: (e) => e.primaryPalette,
      tone: (e) => V(e) ? 90 : 30,
      background: (e) => this.primaryFixedDim(),
      secondBackground: (e) => this.primaryFixed(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  ///////////////////////////////////////////////////////////////////
  // Secondary Fixed [QF]                                          //
  ///////////////////////////////////////////////////////////////////
  secondaryFixed() {
    return l.fromPalette({
      name: "secondary_fixed",
      palette: (e) => e.secondaryPalette,
      tone: (e) => V(e) ? 80 : 90,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.secondaryFixed(), this.secondaryFixedDim(), 10, "lighter", !0)
    });
  }
  secondaryFixedDim() {
    return l.fromPalette({
      name: "secondary_fixed_dim",
      palette: (e) => e.secondaryPalette,
      tone: (e) => V(e) ? 70 : 80,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.secondaryFixed(), this.secondaryFixedDim(), 10, "lighter", !0)
    });
  }
  onSecondaryFixed() {
    return l.fromPalette({
      name: "on_secondary_fixed",
      palette: (e) => e.secondaryPalette,
      tone: (e) => 10,
      background: (e) => this.secondaryFixedDim(),
      secondBackground: (e) => this.secondaryFixed(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  onSecondaryFixedVariant() {
    return l.fromPalette({
      name: "on_secondary_fixed_variant",
      palette: (e) => e.secondaryPalette,
      tone: (e) => V(e) ? 25 : 30,
      background: (e) => this.secondaryFixedDim(),
      secondBackground: (e) => this.secondaryFixed(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  /////////////////////////////////////////////////////////////////
  // Tertiary Fixed [TF]                                         //
  /////////////////////////////////////////////////////////////////
  tertiaryFixed() {
    return l.fromPalette({
      name: "tertiary_fixed",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? 40 : 90,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.tertiaryFixed(), this.tertiaryFixedDim(), 10, "lighter", !0)
    });
  }
  tertiaryFixedDim() {
    return l.fromPalette({
      name: "tertiary_fixed_dim",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? 30 : 80,
      isBackground: !0,
      background: (e) => this.highestSurface(e),
      contrastCurve: (e) => new T(1, 1, 3, 4.5),
      toneDeltaPair: (e) => new L(this.tertiaryFixed(), this.tertiaryFixedDim(), 10, "lighter", !0)
    });
  }
  onTertiaryFixed() {
    return l.fromPalette({
      name: "on_tertiary_fixed",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? 100 : 10,
      background: (e) => this.tertiaryFixedDim(),
      secondBackground: (e) => this.tertiaryFixed(),
      contrastCurve: (e) => new T(4.5, 7, 11, 21)
    });
  }
  onTertiaryFixedVariant() {
    return l.fromPalette({
      name: "on_tertiary_fixed_variant",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => V(e) ? 90 : 30,
      background: (e) => this.tertiaryFixedDim(),
      secondBackground: (e) => this.tertiaryFixed(),
      contrastCurve: (e) => new T(3, 4.5, 7, 11)
    });
  }
  ////////////////////////////////////////////////////////////////
  // Other                                                      //
  ////////////////////////////////////////////////////////////////
  highestSurface(e) {
    return e.isDark ? this.surfaceBright() : this.surfaceDim();
  }
}
function F(r, e = 0, t = 100, n = 1) {
  let a = Ge(r.hue, r.chroma * n, 100, !0);
  return $(e, t, a);
}
function ae(r, e = 0, t = 100) {
  let n = Ge(r.hue, r.chroma, 0, !1);
  return $(e, t, n);
}
function Ge(r, e, t, n) {
  let a = t, o = A.from(r, e, a);
  for (; o.chroma < e && !(t < 0 || t > 100); ) {
    t += n ? -1 : 1;
    const i = A.from(r, e, t);
    o.chroma < i.chroma && (o = i, a = t);
  }
  return a;
}
function C(r) {
  return r === 1.5 ? new T(1.5, 1.5, 3, 5.5) : r === 3 ? new T(3, 3, 4.5, 7) : r === 4.5 ? new T(4.5, 4.5, 7, 11) : r === 6 ? new T(6, 6, 7, 11) : r === 7 ? new T(7, 7, 11, 21) : r === 9 ? new T(9, 9, 11, 21) : r === 11 ? new T(11, 11, 21, 21) : r === 21 ? new T(21, 21, 21, 21) : new T(r, r, 7, 21);
}
class Bt extends At {
  ////////////////////////////////////////////////////////////////
  // Surfaces [S]                                               //
  ////////////////////////////////////////////////////////////////
  surface() {
    const e = l.fromPalette({
      name: "surface",
      palette: (t) => t.neutralPalette,
      tone: (t) => (super.surface().tone(t), t.platform === "phone" ? t.isDark ? 4 : A.isYellow(t.neutralPalette.hue) ? 99 : t.variant === u.VIBRANT ? 97 : 98 : 0),
      isBackground: !0
    });
    return B(super.surface(), "2025", e);
  }
  surfaceDim() {
    const e = l.fromPalette({
      name: "surface_dim",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.isDark ? 4 : A.isYellow(t.neutralPalette.hue) ? 90 : t.variant === u.VIBRANT ? 85 : 87,
      isBackground: !0,
      chromaMultiplier: (t) => {
        if (!t.isDark) {
          if (t.variant === u.NEUTRAL)
            return 2.5;
          if (t.variant === u.TONAL_SPOT)
            return 1.7;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? 2.7 : 1.75;
          if (t.variant === u.VIBRANT)
            return 1.36;
        }
        return 1;
      }
    });
    return B(super.surfaceDim(), "2025", e);
  }
  surfaceBright() {
    const e = l.fromPalette({
      name: "surface_bright",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.isDark ? 18 : A.isYellow(t.neutralPalette.hue) ? 99 : t.variant === u.VIBRANT ? 97 : 98,
      isBackground: !0,
      chromaMultiplier: (t) => {
        if (t.isDark) {
          if (t.variant === u.NEUTRAL)
            return 2.5;
          if (t.variant === u.TONAL_SPOT)
            return 1.7;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? 2.7 : 1.75;
          if (t.variant === u.VIBRANT)
            return 1.36;
        }
        return 1;
      }
    });
    return B(super.surfaceBright(), "2025", e);
  }
  surfaceContainerLowest() {
    const e = l.fromPalette({
      name: "surface_container_lowest",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.isDark ? 0 : 100,
      isBackground: !0
    });
    return B(super.surfaceContainerLowest(), "2025", e);
  }
  surfaceContainerLow() {
    const e = l.fromPalette({
      name: "surface_container_low",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.platform === "phone" ? t.isDark ? 6 : A.isYellow(t.neutralPalette.hue) ? 98 : t.variant === u.VIBRANT ? 95 : 96 : 15,
      isBackground: !0,
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 1.3;
          if (t.variant === u.TONAL_SPOT)
            return 1.25;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? 1.3 : 1.15;
          if (t.variant === u.VIBRANT)
            return 1.08;
        }
        return 1;
      }
    });
    return B(super.surfaceContainerLow(), "2025", e);
  }
  surfaceContainer() {
    const e = l.fromPalette({
      name: "surface_container",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.platform === "phone" ? t.isDark ? 9 : A.isYellow(t.neutralPalette.hue) ? 96 : t.variant === u.VIBRANT ? 92 : 94 : 20,
      isBackground: !0,
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 1.6;
          if (t.variant === u.TONAL_SPOT)
            return 1.4;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? 1.6 : 1.3;
          if (t.variant === u.VIBRANT)
            return 1.15;
        }
        return 1;
      }
    });
    return B(super.surfaceContainer(), "2025", e);
  }
  surfaceContainerHigh() {
    const e = l.fromPalette({
      name: "surface_container_high",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.platform === "phone" ? t.isDark ? 12 : A.isYellow(t.neutralPalette.hue) ? 94 : t.variant === u.VIBRANT ? 90 : 92 : 25,
      isBackground: !0,
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 1.9;
          if (t.variant === u.TONAL_SPOT)
            return 1.5;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? 1.95 : 1.45;
          if (t.variant === u.VIBRANT)
            return 1.22;
        }
        return 1;
      }
    });
    return B(super.surfaceContainerHigh(), "2025", e);
  }
  surfaceContainerHighest() {
    const e = l.fromPalette({
      name: "surface_container_highest",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.isDark ? 15 : A.isYellow(t.neutralPalette.hue) ? 92 : t.variant === u.VIBRANT ? 88 : 90,
      isBackground: !0,
      chromaMultiplier: (t) => t.variant === u.NEUTRAL ? 2.2 : t.variant === u.TONAL_SPOT ? 1.7 : t.variant === u.EXPRESSIVE ? A.isYellow(t.neutralPalette.hue) ? 2.3 : 1.6 : t.variant === u.VIBRANT ? 1.29 : 1
    });
    return B(super.surfaceContainerHighest(), "2025", e);
  }
  onSurface() {
    const e = l.fromPalette({
      name: "on_surface",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.variant === u.VIBRANT ? F(t.neutralPalette, 0, 100, 1.1) : l.getInitialToneFromBackground((n) => n.platform === "phone" ? this.highestSurface(n) : this.surfaceContainerHigh())(t),
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 2.2;
          if (t.variant === u.TONAL_SPOT)
            return 1.7;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? t.isDark ? 3 : 2.3 : 1.6;
        }
        return 1;
      },
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.isDark && t.platform === "phone" ? C(11) : C(9)
    });
    return B(super.onSurface(), "2025", e);
  }
  onSurfaceVariant() {
    const e = l.fromPalette({
      name: "on_surface_variant",
      palette: (t) => t.neutralPalette,
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 2.2;
          if (t.variant === u.TONAL_SPOT)
            return 1.7;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? t.isDark ? 3 : 2.3 : 1.6;
        }
        return 1;
      },
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? t.isDark ? C(6) : C(4.5) : C(7)
    });
    return B(super.onSurfaceVariant(), "2025", e);
  }
  outline() {
    const e = l.fromPalette({
      name: "outline",
      palette: (t) => t.neutralPalette,
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 2.2;
          if (t.variant === u.TONAL_SPOT)
            return 1.7;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? t.isDark ? 3 : 2.3 : 1.6;
        }
        return 1;
      },
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? C(3) : C(4.5)
    });
    return B(super.outline(), "2025", e);
  }
  outlineVariant() {
    const e = l.fromPalette({
      name: "outline_variant",
      palette: (t) => t.neutralPalette,
      chromaMultiplier: (t) => {
        if (t.platform === "phone") {
          if (t.variant === u.NEUTRAL)
            return 2.2;
          if (t.variant === u.TONAL_SPOT)
            return 1.7;
          if (t.variant === u.EXPRESSIVE)
            return A.isYellow(t.neutralPalette.hue) ? t.isDark ? 3 : 2.3 : 1.6;
        }
        return 1;
      },
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? C(1.5) : C(3)
    });
    return B(super.outlineVariant(), "2025", e);
  }
  inverseSurface() {
    const e = l.fromPalette({
      name: "inverse_surface",
      palette: (t) => t.neutralPalette,
      tone: (t) => t.isDark ? 98 : 4,
      isBackground: !0
    });
    return B(super.inverseSurface(), "2025", e);
  }
  inverseOnSurface() {
    const e = l.fromPalette({
      name: "inverse_on_surface",
      palette: (t) => t.neutralPalette,
      background: (t) => this.inverseSurface(),
      contrastCurve: (t) => C(7)
    });
    return B(super.inverseOnSurface(), "2025", e);
  }
  ////////////////////////////////////////////////////////////////
  // Primaries [P]                                              //
  ////////////////////////////////////////////////////////////////
  primary() {
    const e = l.fromPalette({
      name: "primary",
      palette: (t) => t.primaryPalette,
      tone: (t) => t.variant === u.NEUTRAL ? t.platform === "phone" ? t.isDark ? 80 : 40 : 90 : t.variant === u.TONAL_SPOT ? t.platform === "phone" ? t.isDark ? 80 : F(t.primaryPalette) : F(t.primaryPalette, 0, 90) : t.variant === u.EXPRESSIVE ? t.platform === "phone" ? F(t.primaryPalette, 0, A.isYellow(t.primaryPalette.hue) ? 25 : A.isCyan(t.primaryPalette.hue) ? 88 : 98) : F(t.primaryPalette) : t.platform === "phone" ? F(t.primaryPalette, 0, A.isCyan(t.primaryPalette.hue) ? 88 : 98) : F(t.primaryPalette),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? C(4.5) : C(7),
      toneDeltaPair: (t) => t.platform === "phone" ? new L(this.primaryContainer(), this.primary(), 5, "relative_lighter", !0, "farther") : void 0
    });
    return B(super.primary(), "2025", e);
  }
  primaryDim() {
    return l.fromPalette({
      name: "primary_dim",
      palette: (e) => e.primaryPalette,
      tone: (e) => e.variant === u.NEUTRAL ? 85 : e.variant === u.TONAL_SPOT ? F(e.primaryPalette, 0, 90) : F(e.primaryPalette),
      isBackground: !0,
      background: (e) => this.surfaceContainerHigh(),
      contrastCurve: (e) => C(4.5),
      toneDeltaPair: (e) => new L(this.primaryDim(), this.primary(), 5, "darker", !0, "farther")
    });
  }
  onPrimary() {
    const e = l.fromPalette({
      name: "on_primary",
      palette: (t) => t.primaryPalette,
      background: (t) => t.platform === "phone" ? this.primary() : this.primaryDim(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onPrimary(), "2025", e);
  }
  primaryContainer() {
    const e = l.fromPalette({
      name: "primary_container",
      palette: (t) => t.primaryPalette,
      tone: (t) => t.platform === "watch" ? 30 : t.variant === u.NEUTRAL ? t.isDark ? 30 : 90 : t.variant === u.TONAL_SPOT ? t.isDark ? ae(t.primaryPalette, 35, 93) : F(t.primaryPalette, 0, 90) : t.variant === u.EXPRESSIVE ? t.isDark ? F(t.primaryPalette, 30, 93) : F(t.primaryPalette, 78, A.isCyan(t.primaryPalette.hue) ? 88 : 90) : t.isDark ? ae(t.primaryPalette, 66, 93) : F(t.primaryPalette, 66, A.isCyan(t.primaryPalette.hue) ? 88 : 93),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      toneDeltaPair: (t) => t.platform === "phone" ? void 0 : new L(this.primaryContainer(), this.primaryDim(), 10, "darker", !0, "farther"),
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.primaryContainer(), "2025", e);
  }
  onPrimaryContainer() {
    const e = l.fromPalette({
      name: "on_primary_container",
      palette: (t) => t.primaryPalette,
      background: (t) => this.primaryContainer(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onPrimaryContainer(), "2025", e);
  }
  primaryFixed() {
    const e = l.fromPalette({
      name: "primary_fixed",
      palette: (t) => t.primaryPalette,
      tone: (t) => {
        let n = Object.assign({}, t, { isDark: !1, contrastLevel: 0 });
        return this.primaryContainer().getTone(n);
      },
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.primaryFixed(), "2025", e);
  }
  primaryFixedDim() {
    const e = l.fromPalette({
      name: "primary_fixed_dim",
      palette: (t) => t.primaryPalette,
      tone: (t) => this.primaryFixed().getTone(t),
      isBackground: !0,
      toneDeltaPair: (t) => new L(this.primaryFixedDim(), this.primaryFixed(), 5, "darker", !0, "exact")
    });
    return B(super.primaryFixedDim(), "2025", e);
  }
  onPrimaryFixed() {
    const e = l.fromPalette({
      name: "on_primary_fixed",
      palette: (t) => t.primaryPalette,
      background: (t) => this.primaryFixedDim(),
      contrastCurve: (t) => C(7)
    });
    return B(super.onPrimaryFixed(), "2025", e);
  }
  onPrimaryFixedVariant() {
    const e = l.fromPalette({
      name: "on_primary_fixed_variant",
      palette: (t) => t.primaryPalette,
      background: (t) => this.primaryFixedDim(),
      contrastCurve: (t) => C(4.5)
    });
    return B(super.onPrimaryFixedVariant(), "2025", e);
  }
  inversePrimary() {
    const e = l.fromPalette({
      name: "inverse_primary",
      palette: (t) => t.primaryPalette,
      tone: (t) => F(t.primaryPalette),
      background: (t) => this.inverseSurface(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.inversePrimary(), "2025", e);
  }
  ////////////////////////////////////////////////////////////////
  // Secondaries [Q]                                            //
  ////////////////////////////////////////////////////////////////
  secondary() {
    const e = l.fromPalette({
      name: "secondary",
      palette: (t) => t.secondaryPalette,
      tone: (t) => t.platform === "watch" ? t.variant === u.NEUTRAL ? 90 : F(t.secondaryPalette, 0, 90) : t.variant === u.NEUTRAL ? t.isDark ? ae(t.secondaryPalette, 0, 98) : F(t.secondaryPalette) : t.variant === u.VIBRANT ? F(t.secondaryPalette, 0, t.isDark ? 90 : 98) : t.isDark ? 80 : F(t.secondaryPalette),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? C(4.5) : C(7),
      toneDeltaPair: (t) => t.platform === "phone" ? new L(this.secondaryContainer(), this.secondary(), 5, "relative_lighter", !0, "farther") : void 0
    });
    return B(super.secondary(), "2025", e);
  }
  secondaryDim() {
    return l.fromPalette({
      name: "secondary_dim",
      palette: (e) => e.secondaryPalette,
      tone: (e) => e.variant === u.NEUTRAL ? 85 : F(e.secondaryPalette, 0, 90),
      isBackground: !0,
      background: (e) => this.surfaceContainerHigh(),
      contrastCurve: (e) => C(4.5),
      toneDeltaPair: (e) => new L(this.secondaryDim(), this.secondary(), 5, "darker", !0, "farther")
    });
  }
  onSecondary() {
    const e = l.fromPalette({
      name: "on_secondary",
      palette: (t) => t.secondaryPalette,
      background: (t) => t.platform === "phone" ? this.secondary() : this.secondaryDim(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onSecondary(), "2025", e);
  }
  secondaryContainer() {
    const e = l.fromPalette({
      name: "secondary_container",
      palette: (t) => t.secondaryPalette,
      tone: (t) => t.platform === "watch" ? 30 : t.variant === u.VIBRANT ? t.isDark ? ae(t.secondaryPalette, 30, 40) : F(t.secondaryPalette, 84, 90) : t.variant === u.EXPRESSIVE ? t.isDark ? 15 : F(t.secondaryPalette, 90, 95) : t.isDark ? 25 : 90,
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      toneDeltaPair: (t) => t.platform === "watch" ? new L(this.secondaryContainer(), this.secondaryDim(), 10, "darker", !0, "farther") : void 0,
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.secondaryContainer(), "2025", e);
  }
  onSecondaryContainer() {
    const e = l.fromPalette({
      name: "on_secondary_container",
      palette: (t) => t.secondaryPalette,
      background: (t) => this.secondaryContainer(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onSecondaryContainer(), "2025", e);
  }
  secondaryFixed() {
    const e = l.fromPalette({
      name: "secondary_fixed",
      palette: (t) => t.secondaryPalette,
      tone: (t) => {
        let n = Object.assign({}, t, { isDark: !1, contrastLevel: 0 });
        return this.secondaryContainer().getTone(n);
      },
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.secondaryFixed(), "2025", e);
  }
  secondaryFixedDim() {
    const e = l.fromPalette({
      name: "secondary_fixed_dim",
      palette: (t) => t.secondaryPalette,
      tone: (t) => this.secondaryFixed().getTone(t),
      isBackground: !0,
      toneDeltaPair: (t) => new L(this.secondaryFixedDim(), this.secondaryFixed(), 5, "darker", !0, "exact")
    });
    return B(super.secondaryFixedDim(), "2025", e);
  }
  onSecondaryFixed() {
    const e = l.fromPalette({
      name: "on_secondary_fixed",
      palette: (t) => t.secondaryPalette,
      background: (t) => this.secondaryFixedDim(),
      contrastCurve: (t) => C(7)
    });
    return B(super.onSecondaryFixed(), "2025", e);
  }
  onSecondaryFixedVariant() {
    const e = l.fromPalette({
      name: "on_secondary_fixed_variant",
      palette: (t) => t.secondaryPalette,
      background: (t) => this.secondaryFixedDim(),
      contrastCurve: (t) => C(4.5)
    });
    return B(super.onSecondaryFixedVariant(), "2025", e);
  }
  ////////////////////////////////////////////////////////////////
  // Tertiaries [T]                                             //
  ////////////////////////////////////////////////////////////////
  tertiary() {
    const e = l.fromPalette({
      name: "tertiary",
      palette: (t) => t.tertiaryPalette,
      tone: (t) => t.platform === "watch" ? t.variant === u.TONAL_SPOT ? F(t.tertiaryPalette, 0, 90) : F(t.tertiaryPalette) : t.variant === u.EXPRESSIVE || t.variant === u.VIBRANT ? F(t.tertiaryPalette, 0, A.isCyan(t.tertiaryPalette.hue) ? 88 : t.isDark ? 98 : 100) : t.isDark ? F(t.tertiaryPalette, 0, 98) : F(t.tertiaryPalette),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? C(4.5) : C(7),
      toneDeltaPair: (t) => t.platform === "phone" ? new L(this.tertiaryContainer(), this.tertiary(), 5, "relative_lighter", !0, "farther") : void 0
    });
    return B(super.tertiary(), "2025", e);
  }
  tertiaryDim() {
    return l.fromPalette({
      name: "tertiary_dim",
      palette: (e) => e.tertiaryPalette,
      tone: (e) => e.variant === u.TONAL_SPOT ? F(e.tertiaryPalette, 0, 90) : F(e.tertiaryPalette),
      isBackground: !0,
      background: (e) => this.surfaceContainerHigh(),
      contrastCurve: (e) => C(4.5),
      toneDeltaPair: (e) => new L(this.tertiaryDim(), this.tertiary(), 5, "darker", !0, "farther")
    });
  }
  onTertiary() {
    const e = l.fromPalette({
      name: "on_tertiary",
      palette: (t) => t.tertiaryPalette,
      background: (t) => t.platform === "phone" ? this.tertiary() : this.tertiaryDim(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onTertiary(), "2025", e);
  }
  tertiaryContainer() {
    const e = l.fromPalette({
      name: "tertiary_container",
      palette: (t) => t.tertiaryPalette,
      tone: (t) => t.platform === "watch" ? t.variant === u.TONAL_SPOT ? F(t.tertiaryPalette, 0, 90) : F(t.tertiaryPalette) : t.variant === u.NEUTRAL ? t.isDark ? F(t.tertiaryPalette, 0, 93) : F(t.tertiaryPalette, 0, 96) : t.variant === u.TONAL_SPOT ? F(t.tertiaryPalette, 0, t.isDark ? 93 : 100) : t.variant === u.EXPRESSIVE ? F(t.tertiaryPalette, 75, A.isCyan(t.tertiaryPalette.hue) ? 88 : t.isDark ? 93 : 100) : t.isDark ? F(t.tertiaryPalette, 0, 93) : F(t.tertiaryPalette, 72, 100),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      toneDeltaPair: (t) => t.platform === "watch" ? new L(this.tertiaryContainer(), this.tertiaryDim(), 10, "darker", !0, "farther") : void 0,
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.tertiaryContainer(), "2025", e);
  }
  onTertiaryContainer() {
    const e = l.fromPalette({
      name: "on_tertiary_container",
      palette: (t) => t.tertiaryPalette,
      background: (t) => this.tertiaryContainer(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onTertiaryContainer(), "2025", e);
  }
  tertiaryFixed() {
    const e = l.fromPalette({
      name: "tertiary_fixed",
      palette: (t) => t.tertiaryPalette,
      tone: (t) => {
        let n = Object.assign({}, t, { isDark: !1, contrastLevel: 0 });
        return this.tertiaryContainer().getTone(n);
      },
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.tertiaryFixed(), "2025", e);
  }
  tertiaryFixedDim() {
    const e = l.fromPalette({
      name: "tertiary_fixed_dim",
      palette: (t) => t.tertiaryPalette,
      tone: (t) => this.tertiaryFixed().getTone(t),
      isBackground: !0,
      toneDeltaPair: (t) => new L(this.tertiaryFixedDim(), this.tertiaryFixed(), 5, "darker", !0, "exact")
    });
    return B(super.tertiaryFixedDim(), "2025", e);
  }
  onTertiaryFixed() {
    const e = l.fromPalette({
      name: "on_tertiary_fixed",
      palette: (t) => t.tertiaryPalette,
      background: (t) => this.tertiaryFixedDim(),
      contrastCurve: (t) => C(7)
    });
    return B(super.onTertiaryFixed(), "2025", e);
  }
  onTertiaryFixedVariant() {
    const e = l.fromPalette({
      name: "on_tertiary_fixed_variant",
      palette: (t) => t.tertiaryPalette,
      background: (t) => this.tertiaryFixedDim(),
      contrastCurve: (t) => C(4.5)
    });
    return B(super.onTertiaryFixedVariant(), "2025", e);
  }
  ////////////////////////////////////////////////////////////////
  // Errors [E]                                                 //
  ////////////////////////////////////////////////////////////////
  error() {
    const e = l.fromPalette({
      name: "error",
      palette: (t) => t.errorPalette,
      tone: (t) => t.platform === "phone" ? t.isDark ? ae(t.errorPalette, 0, 98) : F(t.errorPalette) : ae(t.errorPalette),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : this.surfaceContainerHigh(),
      contrastCurve: (t) => t.platform === "phone" ? C(4.5) : C(7),
      toneDeltaPair: (t) => t.platform === "phone" ? new L(this.errorContainer(), this.error(), 5, "relative_lighter", !0, "farther") : void 0
    });
    return B(super.error(), "2025", e);
  }
  errorDim() {
    return l.fromPalette({
      name: "error_dim",
      palette: (e) => e.errorPalette,
      tone: (e) => ae(e.errorPalette),
      isBackground: !0,
      background: (e) => this.surfaceContainerHigh(),
      contrastCurve: (e) => C(4.5),
      toneDeltaPair: (e) => new L(this.errorDim(), this.error(), 5, "darker", !0, "farther")
    });
  }
  onError() {
    const e = l.fromPalette({
      name: "on_error",
      palette: (t) => t.errorPalette,
      background: (t) => t.platform === "phone" ? this.error() : this.errorDim(),
      contrastCurve: (t) => t.platform === "phone" ? C(6) : C(7)
    });
    return B(super.onError(), "2025", e);
  }
  errorContainer() {
    const e = l.fromPalette({
      name: "error_container",
      palette: (t) => t.errorPalette,
      tone: (t) => t.platform === "watch" ? 30 : t.isDark ? ae(t.errorPalette, 30, 93) : F(t.errorPalette, 0, 90),
      isBackground: !0,
      background: (t) => t.platform === "phone" ? this.highestSurface(t) : void 0,
      toneDeltaPair: (t) => t.platform === "watch" ? new L(this.errorContainer(), this.errorDim(), 10, "darker", !0, "farther") : void 0,
      contrastCurve: (t) => t.platform === "phone" && t.contrastLevel > 0 ? C(1.5) : void 0
    });
    return B(super.errorContainer(), "2025", e);
  }
  onErrorContainer() {
    const e = l.fromPalette({
      name: "on_error_container",
      palette: (t) => t.errorPalette,
      background: (t) => this.errorContainer(),
      contrastCurve: (t) => t.platform === "phone" ? C(4.5) : C(7)
    });
    return B(super.onErrorContainer(), "2025", e);
  }
  /////////////////////////////////////////////////////////////////
  // Remapped Colors                                             //
  /////////////////////////////////////////////////////////////////
  surfaceVariant() {
    const e = Object.assign(this.surfaceContainerHighest().clone(), { name: "surface_variant" });
    return B(super.surfaceVariant(), "2025", e);
  }
  surfaceTint() {
    const e = Object.assign(this.primary().clone(), { name: "surface_tint" });
    return B(super.surfaceTint(), "2025", e);
  }
  background() {
    const e = Object.assign(this.surface().clone(), { name: "background" });
    return B(super.background(), "2025", e);
  }
  onBackground() {
    const e = Object.assign(this.onSurface().clone(), {
      name: "on_background",
      tone: (t) => t.platform === "watch" ? 100 : this.onSurface().getTone(t)
    });
    return B(super.onBackground(), "2025", e);
  }
}
class s {
  constructor() {
    this.allColors = [
      this.background(),
      this.onBackground(),
      this.surface(),
      this.surfaceDim(),
      this.surfaceBright(),
      this.surfaceContainerLowest(),
      this.surfaceContainerLow(),
      this.surfaceContainer(),
      this.surfaceContainerHigh(),
      this.surfaceContainerHighest(),
      this.onSurface(),
      this.onSurfaceVariant(),
      this.outline(),
      this.outlineVariant(),
      this.inverseSurface(),
      this.inverseOnSurface(),
      this.primary(),
      this.primaryDim(),
      this.onPrimary(),
      this.primaryContainer(),
      this.onPrimaryContainer(),
      this.primaryFixed(),
      this.primaryFixedDim(),
      this.onPrimaryFixed(),
      this.onPrimaryFixedVariant(),
      this.inversePrimary(),
      this.secondary(),
      this.secondaryDim(),
      this.onSecondary(),
      this.secondaryContainer(),
      this.onSecondaryContainer(),
      this.secondaryFixed(),
      this.secondaryFixedDim(),
      this.onSecondaryFixed(),
      this.onSecondaryFixedVariant(),
      this.tertiary(),
      this.tertiaryDim(),
      this.onTertiary(),
      this.tertiaryContainer(),
      this.onTertiaryContainer(),
      this.tertiaryFixed(),
      this.tertiaryFixedDim(),
      this.onTertiaryFixed(),
      this.onTertiaryFixedVariant(),
      this.error(),
      this.errorDim(),
      this.onError(),
      this.errorContainer(),
      this.onErrorContainer()
    ].filter((e) => e !== void 0);
  }
  highestSurface(e) {
    return s.colorSpec.highestSurface(e);
  }
  ////////////////////////////////////////////////////////////////
  // Main Palettes                                              //
  ////////////////////////////////////////////////////////////////
  primaryPaletteKeyColor() {
    return s.colorSpec.primaryPaletteKeyColor();
  }
  secondaryPaletteKeyColor() {
    return s.colorSpec.secondaryPaletteKeyColor();
  }
  tertiaryPaletteKeyColor() {
    return s.colorSpec.tertiaryPaletteKeyColor();
  }
  neutralPaletteKeyColor() {
    return s.colorSpec.neutralPaletteKeyColor();
  }
  neutralVariantPaletteKeyColor() {
    return s.colorSpec.neutralVariantPaletteKeyColor();
  }
  errorPaletteKeyColor() {
    return s.colorSpec.errorPaletteKeyColor();
  }
  ////////////////////////////////////////////////////////////////
  // Surfaces [S]                                               //
  ////////////////////////////////////////////////////////////////
  background() {
    return s.colorSpec.background();
  }
  onBackground() {
    return s.colorSpec.onBackground();
  }
  surface() {
    return s.colorSpec.surface();
  }
  surfaceDim() {
    return s.colorSpec.surfaceDim();
  }
  surfaceBright() {
    return s.colorSpec.surfaceBright();
  }
  surfaceContainerLowest() {
    return s.colorSpec.surfaceContainerLowest();
  }
  surfaceContainerLow() {
    return s.colorSpec.surfaceContainerLow();
  }
  surfaceContainer() {
    return s.colorSpec.surfaceContainer();
  }
  surfaceContainerHigh() {
    return s.colorSpec.surfaceContainerHigh();
  }
  surfaceContainerHighest() {
    return s.colorSpec.surfaceContainerHighest();
  }
  onSurface() {
    return s.colorSpec.onSurface();
  }
  surfaceVariant() {
    return s.colorSpec.surfaceVariant();
  }
  onSurfaceVariant() {
    return s.colorSpec.onSurfaceVariant();
  }
  outline() {
    return s.colorSpec.outline();
  }
  outlineVariant() {
    return s.colorSpec.outlineVariant();
  }
  inverseSurface() {
    return s.colorSpec.inverseSurface();
  }
  inverseOnSurface() {
    return s.colorSpec.inverseOnSurface();
  }
  shadow() {
    return s.colorSpec.shadow();
  }
  scrim() {
    return s.colorSpec.scrim();
  }
  surfaceTint() {
    return s.colorSpec.surfaceTint();
  }
  ////////////////////////////////////////////////////////////////
  // Primaries [P]                                              //
  ////////////////////////////////////////////////////////////////
  primary() {
    return s.colorSpec.primary();
  }
  primaryDim() {
    return s.colorSpec.primaryDim();
  }
  onPrimary() {
    return s.colorSpec.onPrimary();
  }
  primaryContainer() {
    return s.colorSpec.primaryContainer();
  }
  onPrimaryContainer() {
    return s.colorSpec.onPrimaryContainer();
  }
  inversePrimary() {
    return s.colorSpec.inversePrimary();
  }
  /////////////////////////////////////////////////////////////////
  // Primary Fixed [PF]                                          //
  /////////////////////////////////////////////////////////////////
  primaryFixed() {
    return s.colorSpec.primaryFixed();
  }
  primaryFixedDim() {
    return s.colorSpec.primaryFixedDim();
  }
  onPrimaryFixed() {
    return s.colorSpec.onPrimaryFixed();
  }
  onPrimaryFixedVariant() {
    return s.colorSpec.onPrimaryFixedVariant();
  }
  ////////////////////////////////////////////////////////////////
  // Secondaries [Q]                                            //
  ////////////////////////////////////////////////////////////////
  secondary() {
    return s.colorSpec.secondary();
  }
  secondaryDim() {
    return s.colorSpec.secondaryDim();
  }
  onSecondary() {
    return s.colorSpec.onSecondary();
  }
  secondaryContainer() {
    return s.colorSpec.secondaryContainer();
  }
  onSecondaryContainer() {
    return s.colorSpec.onSecondaryContainer();
  }
  /////////////////////////////////////////////////////////////////
  // Secondary Fixed [QF]                                        //
  /////////////////////////////////////////////////////////////////
  secondaryFixed() {
    return s.colorSpec.secondaryFixed();
  }
  secondaryFixedDim() {
    return s.colorSpec.secondaryFixedDim();
  }
  onSecondaryFixed() {
    return s.colorSpec.onSecondaryFixed();
  }
  onSecondaryFixedVariant() {
    return s.colorSpec.onSecondaryFixedVariant();
  }
  ////////////////////////////////////////////////////////////////
  // Tertiaries [T]                                             //
  ////////////////////////////////////////////////////////////////
  tertiary() {
    return s.colorSpec.tertiary();
  }
  tertiaryDim() {
    return s.colorSpec.tertiaryDim();
  }
  onTertiary() {
    return s.colorSpec.onTertiary();
  }
  tertiaryContainer() {
    return s.colorSpec.tertiaryContainer();
  }
  onTertiaryContainer() {
    return s.colorSpec.onTertiaryContainer();
  }
  /////////////////////////////////////////////////////////////////
  // Tertiary Fixed [TF]                                         //
  /////////////////////////////////////////////////////////////////
  tertiaryFixed() {
    return s.colorSpec.tertiaryFixed();
  }
  tertiaryFixedDim() {
    return s.colorSpec.tertiaryFixedDim();
  }
  onTertiaryFixed() {
    return s.colorSpec.onTertiaryFixed();
  }
  onTertiaryFixedVariant() {
    return s.colorSpec.onTertiaryFixedVariant();
  }
  ////////////////////////////////////////////////////////////////
  // Errors [E]                                                 //
  ////////////////////////////////////////////////////////////////
  error() {
    return s.colorSpec.error();
  }
  errorDim() {
    return s.colorSpec.errorDim();
  }
  onError() {
    return s.colorSpec.onError();
  }
  errorContainer() {
    return s.colorSpec.errorContainer();
  }
  onErrorContainer() {
    return s.colorSpec.onErrorContainer();
  }
  // Static variables are deprecated. Use the instance methods to get correct
  // specs based on request.
  /** @deprecated Use highestSurface() instead. */
  static highestSurface(e) {
    return s.colorSpec.highestSurface(e);
  }
}
s.contentAccentToneDelta = 15;
s.colorSpec = new Bt();
s.primaryPaletteKeyColor = s.colorSpec.primaryPaletteKeyColor();
s.secondaryPaletteKeyColor = s.colorSpec.secondaryPaletteKeyColor();
s.tertiaryPaletteKeyColor = s.colorSpec.tertiaryPaletteKeyColor();
s.neutralPaletteKeyColor = s.colorSpec.neutralPaletteKeyColor();
s.neutralVariantPaletteKeyColor = s.colorSpec.neutralVariantPaletteKeyColor();
s.background = s.colorSpec.background();
s.onBackground = s.colorSpec.onBackground();
s.surface = s.colorSpec.surface();
s.surfaceDim = s.colorSpec.surfaceDim();
s.surfaceBright = s.colorSpec.surfaceBright();
s.surfaceContainerLowest = s.colorSpec.surfaceContainerLowest();
s.surfaceContainerLow = s.colorSpec.surfaceContainerLow();
s.surfaceContainer = s.colorSpec.surfaceContainer();
s.surfaceContainerHigh = s.colorSpec.surfaceContainerHigh();
s.surfaceContainerHighest = s.colorSpec.surfaceContainerHighest();
s.onSurface = s.colorSpec.onSurface();
s.surfaceVariant = s.colorSpec.surfaceVariant();
s.onSurfaceVariant = s.colorSpec.onSurfaceVariant();
s.inverseSurface = s.colorSpec.inverseSurface();
s.inverseOnSurface = s.colorSpec.inverseOnSurface();
s.outline = s.colorSpec.outline();
s.outlineVariant = s.colorSpec.outlineVariant();
s.shadow = s.colorSpec.shadow();
s.scrim = s.colorSpec.scrim();
s.surfaceTint = s.colorSpec.surfaceTint();
s.primary = s.colorSpec.primary();
s.onPrimary = s.colorSpec.onPrimary();
s.primaryContainer = s.colorSpec.primaryContainer();
s.onPrimaryContainer = s.colorSpec.onPrimaryContainer();
s.inversePrimary = s.colorSpec.inversePrimary();
s.secondary = s.colorSpec.secondary();
s.onSecondary = s.colorSpec.onSecondary();
s.secondaryContainer = s.colorSpec.secondaryContainer();
s.onSecondaryContainer = s.colorSpec.onSecondaryContainer();
s.tertiary = s.colorSpec.tertiary();
s.onTertiary = s.colorSpec.onTertiary();
s.tertiaryContainer = s.colorSpec.tertiaryContainer();
s.onTertiaryContainer = s.colorSpec.onTertiaryContainer();
s.error = s.colorSpec.error();
s.onError = s.colorSpec.onError();
s.errorContainer = s.colorSpec.errorContainer();
s.onErrorContainer = s.colorSpec.onErrorContainer();
s.primaryFixed = s.colorSpec.primaryFixed();
s.primaryFixedDim = s.colorSpec.primaryFixedDim();
s.onPrimaryFixed = s.colorSpec.onPrimaryFixed();
s.onPrimaryFixedVariant = s.colorSpec.onPrimaryFixedVariant();
s.secondaryFixed = s.colorSpec.secondaryFixed();
s.secondaryFixedDim = s.colorSpec.secondaryFixedDim();
s.onSecondaryFixed = s.colorSpec.onSecondaryFixed();
s.onSecondaryFixedVariant = s.colorSpec.onSecondaryFixedVariant();
s.tertiaryFixed = s.colorSpec.tertiaryFixed();
s.tertiaryFixedDim = s.colorSpec.tertiaryFixedDim();
s.onTertiaryFixed = s.colorSpec.onTertiaryFixed();
s.onTertiaryFixedVariant = s.colorSpec.onTertiaryFixedVariant();
class R {
  static maybeFallbackSpecVersion(e, t) {
    switch (t) {
      case u.EXPRESSIVE:
      case u.VIBRANT:
      case u.TONAL_SPOT:
      case u.NEUTRAL:
        return e;
      default:
        return "2021";
    }
  }
  constructor(e) {
    this.sourceColorArgb = e.sourceColorHct.toInt(), this.variant = e.variant, this.contrastLevel = e.contrastLevel, this.isDark = e.isDark, this.platform = e.platform ?? "phone", this.specVersion = R.maybeFallbackSpecVersion(e.specVersion ?? "2021", this.variant), this.sourceColorHct = e.sourceColorHct, this.primaryPalette = e.primaryPalette ?? le(this.specVersion).getPrimaryPalette(this.variant, e.sourceColorHct, this.isDark, this.platform, this.contrastLevel), this.secondaryPalette = e.secondaryPalette ?? le(this.specVersion).getSecondaryPalette(this.variant, e.sourceColorHct, this.isDark, this.platform, this.contrastLevel), this.tertiaryPalette = e.tertiaryPalette ?? le(this.specVersion).getTertiaryPalette(this.variant, e.sourceColorHct, this.isDark, this.platform, this.contrastLevel), this.neutralPalette = e.neutralPalette ?? le(this.specVersion).getNeutralPalette(this.variant, e.sourceColorHct, this.isDark, this.platform, this.contrastLevel), this.neutralVariantPalette = e.neutralVariantPalette ?? le(this.specVersion).getNeutralVariantPalette(this.variant, e.sourceColorHct, this.isDark, this.platform, this.contrastLevel), this.errorPalette = e.errorPalette ?? le(this.specVersion).getErrorPalette(this.variant, e.sourceColorHct, this.isDark, this.platform, this.contrastLevel) ?? k.fromHueAndChroma(25, 84), this.colors = new s();
  }
  toString() {
    return `Scheme: variant=${u[this.variant]}, mode=${this.isDark ? "dark" : "light"}, platform=${this.platform}, contrastLevel=${this.contrastLevel.toFixed(1)}, seed=${this.sourceColorHct.toString()}, specVersion=${this.specVersion}`;
  }
  /**
   * Returns a new hue based on a piecewise function and input color hue.
   *
   * For example, for the following function:
   * result = 26 if 0 <= hue < 101
   * result = 39 if 101 <= hue < 210
   * result = 28 if 210 <= hue < 360
   *
   * call the function as:
   *
   * const hueBreakpoints = [0, 101, 210, 360];
   * const hues = [26, 39, 28];
   * const result = scheme.piecewise(hue, hueBreakpoints, hues);
   *
   * @param sourceColorHct The input value.
   * @param hueBreakpoints The breakpoints, in sorted order. No default lower or
   *     upper bounds are assumed.
   * @param hues The hues that should be applied when source color's hue is >=
   *     the same index in hueBrakpoints array, and < the hue at the next index
   *     in hueBrakpoints array. Otherwise, the source color's hue is returned.
   */
  static getPiecewiseHue(e, t, n) {
    const a = Math.min(t.length - 1, n.length), o = e.hue;
    for (let i = 0; i < a; i++)
      if (o >= t[i] && o < t[i + 1])
        return j(n[i]);
    return o;
  }
  /**
   * Returns a shifted hue based on a piecewise function and input color hue.
   *
   * For example, for the following function:
   * result = hue + 26 if 0 <= hue < 101
   * result = hue - 39 if 101 <= hue < 210
   * result = hue + 28 if 210 <= hue < 360
   *
   * call the function as:
   *
   * const hueBreakpoints = [0, 101, 210, 360];
   * const hues = [26, -39, 28];
   * const result = scheme.getRotatedHue(hue, hueBreakpoints, hues);
   *
   * @param sourceColorHct the source color of the theme, in HCT.
   * @param hueBreakpoints The "breakpoints", i.e. the hues at which a rotation
   *     should be apply. No default lower or upper bounds are assumed.
   * @param rotations The rotation that should be applied when source color's
   *     hue is >= the same index in hues array, and < the hue at the next
   *     index in hues array. Otherwise, the source color's hue is returned.
   */
  static getRotatedHue(e, t, n) {
    let a = R.getPiecewiseHue(e, t, n);
    return Math.min(t.length - 1, n.length) <= 0 && (a = 0), j(e.hue + a);
  }
  getArgb(e) {
    return e.getArgb(this);
  }
  getHct(e) {
    return e.getHct(this);
  }
  // Palette key colors
  get primaryPaletteKeyColor() {
    return this.getArgb(this.colors.primaryPaletteKeyColor());
  }
  get secondaryPaletteKeyColor() {
    return this.getArgb(this.colors.secondaryPaletteKeyColor());
  }
  get tertiaryPaletteKeyColor() {
    return this.getArgb(this.colors.tertiaryPaletteKeyColor());
  }
  get neutralPaletteKeyColor() {
    return this.getArgb(this.colors.neutralPaletteKeyColor());
  }
  get neutralVariantPaletteKeyColor() {
    return this.getArgb(this.colors.neutralVariantPaletteKeyColor());
  }
  get errorPaletteKeyColor() {
    return this.getArgb(this.colors.errorPaletteKeyColor());
  }
  // Surface colors
  get background() {
    return this.getArgb(this.colors.background());
  }
  get onBackground() {
    return this.getArgb(this.colors.onBackground());
  }
  get surface() {
    return this.getArgb(this.colors.surface());
  }
  get surfaceDim() {
    return this.getArgb(this.colors.surfaceDim());
  }
  get surfaceBright() {
    return this.getArgb(this.colors.surfaceBright());
  }
  get surfaceContainerLowest() {
    return this.getArgb(this.colors.surfaceContainerLowest());
  }
  get surfaceContainerLow() {
    return this.getArgb(this.colors.surfaceContainerLow());
  }
  get surfaceContainer() {
    return this.getArgb(this.colors.surfaceContainer());
  }
  get surfaceContainerHigh() {
    return this.getArgb(this.colors.surfaceContainerHigh());
  }
  get surfaceContainerHighest() {
    return this.getArgb(this.colors.surfaceContainerHighest());
  }
  get onSurface() {
    return this.getArgb(this.colors.onSurface());
  }
  get surfaceVariant() {
    return this.getArgb(this.colors.surfaceVariant());
  }
  get onSurfaceVariant() {
    return this.getArgb(this.colors.onSurfaceVariant());
  }
  get inverseSurface() {
    return this.getArgb(this.colors.inverseSurface());
  }
  get inverseOnSurface() {
    return this.getArgb(this.colors.inverseOnSurface());
  }
  get outline() {
    return this.getArgb(this.colors.outline());
  }
  get outlineVariant() {
    return this.getArgb(this.colors.outlineVariant());
  }
  get shadow() {
    return this.getArgb(this.colors.shadow());
  }
  get scrim() {
    return this.getArgb(this.colors.scrim());
  }
  get surfaceTint() {
    return this.getArgb(this.colors.surfaceTint());
  }
  // Primary colors
  get primary() {
    return this.getArgb(this.colors.primary());
  }
  get primaryDim() {
    const e = this.colors.primaryDim();
    if (e === void 0)
      throw new Error("`primaryDim` color is undefined prior to 2025 spec.");
    return this.getArgb(e);
  }
  get onPrimary() {
    return this.getArgb(this.colors.onPrimary());
  }
  get primaryContainer() {
    return this.getArgb(this.colors.primaryContainer());
  }
  get onPrimaryContainer() {
    return this.getArgb(this.colors.onPrimaryContainer());
  }
  get primaryFixed() {
    return this.getArgb(this.colors.primaryFixed());
  }
  get primaryFixedDim() {
    return this.getArgb(this.colors.primaryFixedDim());
  }
  get onPrimaryFixed() {
    return this.getArgb(this.colors.onPrimaryFixed());
  }
  get onPrimaryFixedVariant() {
    return this.getArgb(this.colors.onPrimaryFixedVariant());
  }
  get inversePrimary() {
    return this.getArgb(this.colors.inversePrimary());
  }
  // Secondary colors
  get secondary() {
    return this.getArgb(this.colors.secondary());
  }
  get secondaryDim() {
    const e = this.colors.secondaryDim();
    if (e === void 0)
      throw new Error("`secondaryDim` color is undefined prior to 2025 spec.");
    return this.getArgb(e);
  }
  get onSecondary() {
    return this.getArgb(this.colors.onSecondary());
  }
  get secondaryContainer() {
    return this.getArgb(this.colors.secondaryContainer());
  }
  get onSecondaryContainer() {
    return this.getArgb(this.colors.onSecondaryContainer());
  }
  get secondaryFixed() {
    return this.getArgb(this.colors.secondaryFixed());
  }
  get secondaryFixedDim() {
    return this.getArgb(this.colors.secondaryFixedDim());
  }
  get onSecondaryFixed() {
    return this.getArgb(this.colors.onSecondaryFixed());
  }
  get onSecondaryFixedVariant() {
    return this.getArgb(this.colors.onSecondaryFixedVariant());
  }
  // Tertiary colors
  get tertiary() {
    return this.getArgb(this.colors.tertiary());
  }
  get tertiaryDim() {
    const e = this.colors.tertiaryDim();
    if (e === void 0)
      throw new Error("`tertiaryDim` color is undefined prior to 2025 spec.");
    return this.getArgb(e);
  }
  get onTertiary() {
    return this.getArgb(this.colors.onTertiary());
  }
  get tertiaryContainer() {
    return this.getArgb(this.colors.tertiaryContainer());
  }
  get onTertiaryContainer() {
    return this.getArgb(this.colors.onTertiaryContainer());
  }
  get tertiaryFixed() {
    return this.getArgb(this.colors.tertiaryFixed());
  }
  get tertiaryFixedDim() {
    return this.getArgb(this.colors.tertiaryFixedDim());
  }
  get onTertiaryFixed() {
    return this.getArgb(this.colors.onTertiaryFixed());
  }
  get onTertiaryFixedVariant() {
    return this.getArgb(this.colors.onTertiaryFixedVariant());
  }
  // Error colors
  get error() {
    return this.getArgb(this.colors.error());
  }
  get errorDim() {
    const e = this.colors.errorDim();
    if (e === void 0)
      throw new Error("`errorDim` color is undefined prior to 2025 spec.");
    return this.getArgb(e);
  }
  get onError() {
    return this.getArgb(this.colors.onError());
  }
  get errorContainer() {
    return this.getArgb(this.colors.errorContainer());
  }
  get onErrorContainer() {
    return this.getArgb(this.colors.onErrorContainer());
  }
}
R.DEFAULT_SPEC_VERSION = "2021";
R.DEFAULT_PLATFORM = "phone";
class Je {
  //////////////////////////////////////////////////////////////////
  // Scheme Palettes                                              //
  //////////////////////////////////////////////////////////////////
  getPrimaryPalette(e, t, n, a, o) {
    switch (e) {
      case u.CONTENT:
      case u.FIDELITY:
        return k.fromHueAndChroma(t.hue, t.chroma);
      case u.FRUIT_SALAD:
        return k.fromHueAndChroma(j(t.hue - 50), 48);
      case u.MONOCHROME:
        return k.fromHueAndChroma(t.hue, 0);
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, 12);
      case u.RAINBOW:
        return k.fromHueAndChroma(t.hue, 48);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, 36);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(j(t.hue + 240), 40);
      case u.VIBRANT:
        return k.fromHueAndChroma(t.hue, 200);
      default:
        throw new Error(`Unsupported variant: ${e}`);
    }
  }
  getSecondaryPalette(e, t, n, a, o) {
    switch (e) {
      case u.CONTENT:
      case u.FIDELITY:
        return k.fromHueAndChroma(t.hue, Math.max(t.chroma - 32, t.chroma * 0.5));
      case u.FRUIT_SALAD:
        return k.fromHueAndChroma(j(t.hue - 50), 36);
      case u.MONOCHROME:
        return k.fromHueAndChroma(t.hue, 0);
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, 8);
      case u.RAINBOW:
        return k.fromHueAndChroma(t.hue, 16);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, 16);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 21, 51, 121, 151, 191, 271, 321, 360], [45, 95, 45, 20, 45, 90, 45, 45, 45]), 24);
      case u.VIBRANT:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 41, 61, 101, 131, 181, 251, 301, 360], [18, 15, 10, 12, 15, 18, 15, 12, 12]), 24);
      default:
        throw new Error(`Unsupported variant: ${e}`);
    }
  }
  getTertiaryPalette(e, t, n, a, o) {
    switch (e) {
      case u.CONTENT:
        return k.fromHct(pe.fixIfDisliked(new he(t).analogous(
          /* count= */
          3,
          /* divisions= */
          6
        )[2]));
      case u.FIDELITY:
        return k.fromHct(pe.fixIfDisliked(new he(t).complement));
      case u.FRUIT_SALAD:
        return k.fromHueAndChroma(t.hue, 36);
      case u.MONOCHROME:
        return k.fromHueAndChroma(t.hue, 0);
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, 16);
      case u.RAINBOW:
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(j(t.hue + 60), 24);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 21, 51, 121, 151, 191, 271, 321, 360], [120, 120, 20, 45, 20, 15, 20, 120, 120]), 32);
      case u.VIBRANT:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 41, 61, 101, 131, 181, 251, 301, 360], [35, 30, 20, 25, 30, 35, 30, 25, 25]), 32);
      default:
        throw new Error(`Unsupported variant: ${e}`);
    }
  }
  getNeutralPalette(e, t, n, a, o) {
    switch (e) {
      case u.CONTENT:
      case u.FIDELITY:
        return k.fromHueAndChroma(t.hue, t.chroma / 8);
      case u.FRUIT_SALAD:
        return k.fromHueAndChroma(t.hue, 10);
      case u.MONOCHROME:
        return k.fromHueAndChroma(t.hue, 0);
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, 2);
      case u.RAINBOW:
        return k.fromHueAndChroma(t.hue, 0);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, 6);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(j(t.hue + 15), 8);
      case u.VIBRANT:
        return k.fromHueAndChroma(t.hue, 10);
      default:
        throw new Error(`Unsupported variant: ${e}`);
    }
  }
  getNeutralVariantPalette(e, t, n, a, o) {
    switch (e) {
      case u.CONTENT:
        return k.fromHueAndChroma(t.hue, t.chroma / 8 + 4);
      case u.FIDELITY:
        return k.fromHueAndChroma(t.hue, t.chroma / 8 + 4);
      case u.FRUIT_SALAD:
        return k.fromHueAndChroma(t.hue, 16);
      case u.MONOCHROME:
        return k.fromHueAndChroma(t.hue, 0);
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, 2);
      case u.RAINBOW:
        return k.fromHueAndChroma(t.hue, 0);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, 8);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(j(t.hue + 15), 12);
      case u.VIBRANT:
        return k.fromHueAndChroma(t.hue, 12);
      default:
        throw new Error(`Unsupported variant: ${e}`);
    }
  }
  getErrorPalette(e, t, n, a, o) {
  }
}
class q extends Je {
  //////////////////////////////////////////////////////////////////
  // Scheme Palettes                                              //
  //////////////////////////////////////////////////////////////////
  getPrimaryPalette(e, t, n, a, o) {
    switch (e) {
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, a === "phone" ? A.isBlue(t.hue) ? 12 : 8 : A.isBlue(t.hue) ? 16 : 12);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, a === "phone" && n ? 26 : 32);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(t.hue, a === "phone" ? n ? 36 : 48 : 40);
      case u.VIBRANT:
        return k.fromHueAndChroma(t.hue, a === "phone" ? 74 : 56);
      default:
        return super.getPrimaryPalette(e, t, n, a, o);
    }
  }
  getSecondaryPalette(e, t, n, a, o) {
    switch (e) {
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, a === "phone" ? A.isBlue(t.hue) ? 6 : 4 : A.isBlue(t.hue) ? 10 : 6);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, 16);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 105, 140, 204, 253, 278, 300, 333, 360], [-160, 155, -100, 96, -96, -156, -165, -160]), a === "phone" && n ? 16 : 24);
      case u.VIBRANT:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 38, 105, 140, 333, 360], [-14, 10, -14, 10, -14]), a === "phone" ? 56 : 36);
      default:
        return super.getSecondaryPalette(e, t, n, a, o);
    }
  }
  getTertiaryPalette(e, t, n, a, o) {
    switch (e) {
      case u.NEUTRAL:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 38, 105, 161, 204, 278, 333, 360], [-32, 26, 10, -39, 24, -15, -32]), a === "phone" ? 20 : 36);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 20, 71, 161, 333, 360], [-40, 48, -32, 40, -32]), a === "phone" ? 28 : 32);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 105, 140, 204, 253, 278, 300, 333, 360], [-165, 160, -105, 101, -101, -160, -170, -165]), 48);
      case u.VIBRANT:
        return k.fromHueAndChroma(R.getRotatedHue(t, [0, 38, 71, 105, 140, 161, 253, 333, 360], [-72, 35, 24, -24, 62, 50, 62, -72]), 56);
      default:
        return super.getTertiaryPalette(e, t, n, a, o);
    }
  }
  static getExpressiveNeutralHue(e) {
    return R.getRotatedHue(e, [0, 71, 124, 253, 278, 300, 360], [10, 0, 10, 0, 10, 0]);
  }
  static getExpressiveNeutralChroma(e, t, n) {
    const a = q.getExpressiveNeutralHue(e);
    return n === "phone" ? t ? A.isYellow(a) ? 6 : 14 : 18 : 12;
  }
  static getVibrantNeutralHue(e) {
    return R.getRotatedHue(e, [0, 38, 105, 140, 333, 360], [-14, 10, -14, 10, -14]);
  }
  static getVibrantNeutralChroma(e, t) {
    const n = q.getVibrantNeutralHue(e);
    return t === "phone" || A.isBlue(n) ? 28 : 20;
  }
  getNeutralPalette(e, t, n, a, o) {
    switch (e) {
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, a === "phone" ? 1.4 : 6);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, a === "phone" ? 5 : 10);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(q.getExpressiveNeutralHue(t), q.getExpressiveNeutralChroma(t, n, a));
      case u.VIBRANT:
        return k.fromHueAndChroma(q.getVibrantNeutralHue(t), q.getVibrantNeutralChroma(t, a));
      default:
        return super.getNeutralPalette(e, t, n, a, o);
    }
  }
  getNeutralVariantPalette(e, t, n, a, o) {
    switch (e) {
      case u.NEUTRAL:
        return k.fromHueAndChroma(t.hue, (a === "phone" ? 1.4 : 6) * 2.2);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(t.hue, (a === "phone" ? 5 : 10) * 1.7);
      case u.EXPRESSIVE:
        const i = q.getExpressiveNeutralHue(t), c = q.getExpressiveNeutralChroma(t, n, a);
        return k.fromHueAndChroma(i, c * (i >= 105 && i < 125 ? 1.6 : 2.3));
      case u.VIBRANT:
        const h = q.getVibrantNeutralHue(t), p = q.getVibrantNeutralChroma(t, a);
        return k.fromHueAndChroma(h, p * 1.29);
      default:
        return super.getNeutralVariantPalette(e, t, n, a, o);
    }
  }
  getErrorPalette(e, t, n, a, o) {
    const i = R.getPiecewiseHue(t, [0, 3, 13, 23, 33, 43, 153, 273, 360], [12, 22, 32, 12, 22, 32, 22, 12]);
    switch (e) {
      case u.NEUTRAL:
        return k.fromHueAndChroma(i, a === "phone" ? 50 : 40);
      case u.TONAL_SPOT:
        return k.fromHueAndChroma(i, a === "phone" ? 60 : 48);
      case u.EXPRESSIVE:
        return k.fromHueAndChroma(i, a === "phone" ? 64 : 48);
      case u.VIBRANT:
        return k.fromHueAndChroma(i, a === "phone" ? 80 : 60);
      default:
        return super.getErrorPalette(e, t, n, a, o);
    }
  }
}
const wt = new Je(), Ft = new q();
function le(r) {
  return r === "2025" ? Ft : wt;
}
class Dt extends R {
  constructor(e, t, n, a = R.DEFAULT_SPEC_VERSION, o = R.DEFAULT_PLATFORM) {
    super({
      sourceColorHct: e,
      variant: u.CONTENT,
      contrastLevel: n,
      isDark: t,
      platform: o,
      specVersion: a
    });
  }
}
class Rt extends R {
  constructor(e, t, n, a = R.DEFAULT_SPEC_VERSION, o = R.DEFAULT_PLATFORM) {
    super({
      sourceColorHct: e,
      variant: u.EXPRESSIVE,
      contrastLevel: n,
      isDark: t,
      platform: o,
      specVersion: a
    });
  }
}
class It extends R {
  constructor(e, t, n, a = R.DEFAULT_SPEC_VERSION, o = R.DEFAULT_PLATFORM) {
    super({
      sourceColorHct: e,
      variant: u.NEUTRAL,
      contrastLevel: n,
      isDark: t,
      platform: o,
      specVersion: a
    });
  }
}
class Qe extends R {
  constructor(e, t, n, a = R.DEFAULT_SPEC_VERSION, o = R.DEFAULT_PLATFORM) {
    super({
      sourceColorHct: e,
      variant: u.TONAL_SPOT,
      contrastLevel: n,
      isDark: t,
      platform: o,
      specVersion: a
    });
  }
}
class Lt extends R {
  constructor(e, t, n, a = R.DEFAULT_SPEC_VERSION, o = R.DEFAULT_PLATFORM) {
    super({
      sourceColorHct: e,
      variant: u.VIBRANT,
      contrastLevel: n,
      isDark: t,
      platform: o,
      specVersion: a
    });
  }
}
function me(r) {
  const e = Le(r), t = Ee(r), n = Me(r), a = [e.toString(16), t.toString(16), n.toString(16)];
  for (const [o, i] of a.entries())
    i.length === 1 && (a[o] = "0" + i);
  return "#" + a.join("");
}
function Et(r) {
  r = r.replace("#", "");
  const e = r.length === 3, t = r.length === 6, n = r.length === 8;
  if (!e && !t && !n)
    throw new Error("unexpected hex " + r);
  let a = 0, o = 0, i = 0;
  return e ? (a = Q(r.slice(0, 1).repeat(2)), o = Q(r.slice(1, 2).repeat(2)), i = Q(r.slice(2, 3).repeat(2))) : t ? (a = Q(r.slice(0, 2)), o = Q(r.slice(2, 4)), i = Q(r.slice(4, 6))) : n && (a = Q(r.slice(2, 4)), o = Q(r.slice(4, 6)), i = Q(r.slice(6, 8))), (255 << 24 | (a & 255) << 16 | (o & 255) << 8 | i & 255) >>> 0;
}
function Q(r) {
  return parseInt(r, 16);
}
function De(r) {
  return [parseInt(r.slice(1, 3), 16), parseInt(r.slice(3, 5), 16), parseInt(r.slice(5, 7), 16)];
}
function Mt(r, e, t) {
  return `#${[r, e, t].map((n) => n.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}
function et(r, e, t) {
  const n = De(r), a = De(e);
  return Mt(...a.map((o, i) => Math.round(o + (n[i] - o) * t / 255)));
}
function $e(r, e, t) {
  return et(e, r, Math.round(t * 255));
}
function Se(r, e) {
  const [t, n, a] = De(r);
  return `rgba(${t}, ${n}, ${a}, ${(e / 255).toFixed(3)})`;
}
const Ot = {
  primary20: "#062E6F",
  primary40: "#0B57D0",
  primary80: "#A8C7FA",
  primary90: "#D3E3FD",
  primary95: "#ECF3FE",
  secondary15: "#002845",
  secondary25: "#003F66",
  secondary30: "#004A77",
  secondary90: "#D3E3FD",
  neutral10: "#1F1F1F",
  neutral12: "#1F2020",
  neutral15: "#282828",
  neutral25: "#3C3C3C",
  neutral30: "#474747",
  neutral80: "#C7C7C7",
  neutral90: "#E3E3E3",
  neutral99: "#FDFCFB",
  neutral100: "#FFFFFF",
  surfaceFgLight: "#6991D6"
};
function tt(r, e, t, n, a, o, i) {
  const c = (h, p) => me(h.tone(p));
  return {
    primary20: c(r, 20),
    primary30: c(r, 30),
    primary40: c(r, 40),
    primary80: c(r, 80),
    primary90: c(r, 90),
    primary95: c(r, 95),
    secondary12: c(e, 12),
    secondary15: c(e, 15),
    secondary25: c(e, 25),
    secondary30: c(e, 30),
    secondary40: c(e, 40),
    secondary80: c(e, 80),
    secondary90: c(e, 90),
    tertiary40: c(t, 40),
    tertiary90: c(t, 90),
    neutral10: c(n, 10),
    neutral12: c(n, 12),
    neutral15: c(n, 15),
    neutral25: c(n, 25),
    neutral30: c(n, 30),
    neutral80: c(n, 80),
    neutral90: c(n, 90),
    neutral94: c(n, 94),
    neutral95: c(n, 95),
    neutral98: c(n, 98),
    neutral99: c(n, 99),
    neutral100: c(n, 100),
    neutralVariant30: c(a, 30),
    neutralVariant50: c(a, 50),
    neutralVariant80: c(a, 80),
    neutralVariant90: c(a, 90),
    error40: "#B3261E",
    error80: "#F2B8B5",
    surfaceFgLight: o,
    surfaceFgDark: i
  };
}
function Ht(r, e, t) {
  const n = t === "seed", a = t === "grayscale";
  if (!e) {
    const o = n ? r.neutral99 : r.neutral100, i = a ? r.neutral94 : et(r.surfaceFgLight, o, 30);
    return {
      sysHeader: n ? r.secondary90 : r.primary90,
      sysBase: n ? r.neutral98 : r.neutral100,
      sysOnSurface: r.neutral10,
      sysOnSurfaceSecondary: n ? r.secondary30 : r.neutral30,
      sysOnHeaderDivider: r.primary80,
      sysStateHeaderHover: r.primary80,
      sysHeaderContainer: r.primary95,
      sysOmniboxContainer: i,
      sysAccent: r.primary40,
      sysHoverDimBlend: Se(r.primary20, 46),
      sysHoverOnSubtle: Se(r.neutral10, 15)
    };
  }
  return {
    sysHeader: n ? r.secondary12 : r.neutral12,
    sysBase: n ? r.secondary25 : r.neutral25,
    sysOnSurface: r.neutral90,
    sysOnSurfaceSecondary: n ? r.secondary80 : r.neutral80,
    sysOnHeaderDivider: n ? r.secondary25 : r.neutral25,
    sysStateHeaderHover: n ? r.primary30 : r.secondary30,
    sysHeaderContainer: n ? r.secondary25 : r.neutral25,
    sysOmniboxContainer: n ? r.secondary15 : r.neutral15,
    sysAccent: r.primary80,
    sysHoverDimBlend: Se(r.neutral99, 26),
    sysHoverOnSubtle: Se(r.neutral99, 26)
  };
}
function Nt(r, e) {
  return {
    frame: r.sysHeader,
    frameInactive: e ? "#323232" : $e(r.sysHeader, "#FFFFFF", 0.15),
    toolbar: r.sysBase,
    toolbarText: r.sysOnSurface,
    toolbarIcon: r.sysOnSurfaceSecondary,
    tabStripBg: r.sysHeader,
    activeTabBg: r.sysBase,
    activeTabText: r.sysOnSurface,
    inactiveTabText: e ? "#9AA0A6" : r.sysOnSurfaceSecondary,
    inactiveTabHover: r.sysStateHeaderHover,
    omniboxBg: r.sysOmniboxContainer,
    omniboxBgHover: e ? "#44454A" : $e(r.sysOmniboxContainer, "#000000", 0.04),
    omniboxText: r.sysOnSurface,
    omniboxTextDim: r.sysOnSurfaceSecondary,
    separator: e ? "#3C4043" : "#DADCE0",
    tabDivider: r.sysOnHeaderDivider,
    accent: r.sysAccent,
    headerContainerBg: r.sysHeaderContainer,
    omniboxActionHover: r.sysHoverDimBlend,
    toolbarBtnHover: r.sysHoverOnSubtle
  };
}
const Vt = {
  tonalSpot: Qe,
  neutral: It,
  vibrant: Lt,
  expressive: Rt,
  content: Dt
};
function _t(r, e = "tonalSpot") {
  const t = A.fromInt(Et(r)), n = new (Vt[e] || Qe)(t, !1, 0), {
    primaryPalette: a,
    secondaryPalette: o,
    tertiaryPalette: i,
    neutralPalette: c,
    neutralVariantPalette: h
  } = n;
  return tt(
    a,
    o,
    i,
    c,
    h,
    me(a.tone(40)),
    me(a.tone(80))
  );
}
function zt() {
  const r = k.fromHct(A.fromInt(4286611584));
  return tt(
    r,
    r,
    r,
    r,
    r,
    me(r.tone(40)),
    me(r.tone(80))
  );
}
function rt({ mode: r = "baseline", seedColor: e, variant: t = "tonalSpot", isDark: n = !1 }) {
  const a = r === "seed" ? _t(e, t) : r === "grayscale" ? zt() : Ot;
  return Nt(Ht(a, n, r), n);
}
const fr = rt({ mode: "baseline", isDark: !1 }), pr = rt({ mode: "baseline", isDark: !0 }), f = {
  // Tab (tab_style.cc, layout_constants.cc)
  tabHeight: 34,
  // kTabHeight = 34 + overlap(1) = 35
  tabStripHeight: 41,
  // kTabHeight(35) + kTabStripPadding(6)
  tabStripPadding: 6,
  tabTopCornerRadius: 10,
  tabBottomCornerRadius: 12,
  tabOverlap: 18,
  // 2*12 - (4 + 2)
  tabStandardWidth: 256,
  // kTabWidth(232) + 2*bottomCornerR(12)
  tabMinWidth: 36,
  tabCloseButtonSize: 16,
  tabSeparatorHeight: 16,
  tabSeparatorThickness: 2,
  tabSeparatorHMargin: 2,
  tabSeparatorCornerRadius: 1,
  tabAfterTitlePadding: 4,
  tabstripToolbarOverlap: 1,
  tabVerticalPadding: 6,
  tabHorizontalPadding: 8,
  // Hover rect (tab_style_views.cc)
  hoverRectInsetX: 12,
  hoverRectHeight: 28,
  hoverRectCornerRadius: 10,
  // Toolbar (layout_constants.cc)
  toolbarButtonHeight: 34,
  toolbarInteriorMarginV: 6,
  toolbarInteriorMarginH: 5,
  toolbarElementPadding: 4,
  toolbarStandardSpacing: 9,
  toolbarIconSize: 20,
  toolbarDividerWidth: 2,
  toolbarDividerHeight: 16,
  toolbarDividerCornerRadius: 1,
  toolbarDividerSpacing: 9,
  // Omnibox / Location Bar (layout_constants.cc)
  omniboxHeight: 34,
  omniboxBorderRadius: 17,
  // height / 2
  omniboxIconSize: 16,
  omniboxTrailingIcon: 20,
  // kLocationBarTrailingIconSize
  omniboxChildRadius: 12,
  omniboxLeadingEdgePadding: 5,
  omniboxTextLeftPadding: 8,
  // text_left in location_bar_view.cc
  omniboxTrailingEdgePadding: 12,
  // Window (custom_frame_view.cc)
  captionButtonWidth: 46,
  captionButtonHeight: 32,
  // Side Panel (side_panel.cc, side_panel_header.cc)
  sidePanelContentWidth: 360,
  sidePanelHeaderHeight: 40,
  sidePanelHeaderButtonSize: 20,
  sidePanelHeaderIconSize: 16,
  sidePanelHeaderMarginH: 4,
  sidePanelContentCornerRadius: 16,
  sidePanelBorderPadding: 8,
  // Bookmark Bar (layout_constants.cc, bookmark_button_util.h, chrome_layout_provider.cc)
  bookmarkBarHeight: 34,
  // kBookmarkBarButtonHeight(28) + 6 vertical margin
  bookmarkBarButtonHeight: 28,
  // kBookmarkBarButtonHeight (non-touch)
  bookmarkBarButtonPadding: 4,
  // kToolbarElementPadding (between buttons)
  bookmarkBarButtonInset: 6,
  // INSETS_BOOKMARKS_BAR_BUTTON (uniform)
  bookmarkBarImageLabelSpacing: 6,
  // kBookmarkBarButtonImageLabelPadding
  bookmarkBarMaxButtonWidth: 150,
  // kMaxButtonWidth
  bookmarkBarLeadingMargin: 6,
  // kBookmarkBarLeadingMargin
  bookmarkBarTrailingMargin: 8,
  // kBookmarkBarTrailingMargin
  bookmarkBarFaviconSize: 16,
  // gfx::kFaviconSize
  bookmarkBarSeparatorThickness: 2,
  // kBookmarkBarSeparatorThickness
  bookmarkBarSeparatorPadding: 8
  // kSeparatorPadding
};
function Ut(r, e, t) {
  const n = f.tabTopCornerRadius, a = f.tabBottomCornerRadius, o = a, i = o, c = r - o;
  return [
    `M 0 ${t}`,
    `L ${i - a} ${t}`,
    `A ${a} ${a} 0 0 0 ${i} ${t - a}`,
    `L ${i} ${e + n}`,
    `A ${n} ${n} 0 0 1 ${i + n} ${e}`,
    `L ${c - n} ${e}`,
    `A ${n} ${n} 0 0 1 ${c} ${e + n}`,
    `L ${c} ${t - a}`,
    `A ${a} ${a} 0 0 0 ${c + a} ${t}`,
    `L ${r} ${t}`
  ].join(" ");
}
function $t({
  title: r = "New Tab",
  favicon: e,
  active: t = !1,
  nextIsActive: n = !1,
  theme: a,
  width: o = 240,
  onClose: i,
  onClick: c
}) {
  const h = f.tabStripHeight, p = o, y = Ut(p, f.tabStripPadding, h), S = t ? a.activeTabText : a.inactiveTabText, b = f.tabBottomCornerRadius + f.tabHorizontalPadding, v = b + f.tabCloseButtonSize + f.tabAfterTitlePadding, g = f.tabStripPadding + f.tabVerticalPadding, m = !t && !n, w = (h - f.tabstripToolbarOverlap - f.tabStripPadding * 2 - f.tabSeparatorHeight) / 2 + f.tabStripPadding;
  return /* @__PURE__ */ Y(
    "div",
    {
      onClick: c,
      className: "chrome-tab",
      style: {
        position: "relative",
        width: p,
        height: h,
        cursor: "pointer",
        flexShrink: 0,
        marginRight: -f.tabOverlap,
        zIndex: t ? 2 : 1
      },
      children: [
        /* @__PURE__ */ Y(
          "svg",
          {
            width: p,
            height: h,
            viewBox: `0 0 ${p} ${h}`,
            style: { position: "absolute", top: 0, left: 0 },
            children: [
              /* @__PURE__ */ d("path", { d: y, fill: t ? a.activeTabBg : "transparent" }),
              !t && /* @__PURE__ */ d(
                "rect",
                {
                  x: f.hoverRectInsetX,
                  y: f.tabStripPadding,
                  width: p - f.hoverRectInsetX * 2,
                  height: f.hoverRectHeight,
                  rx: f.hoverRectCornerRadius,
                  ry: f.hoverRectCornerRadius,
                  fill: a.inactiveTabHover,
                  className: "tab-hover-rect"
                }
              )
            ]
          }
        ),
        m && /* @__PURE__ */ d(
          "div",
          {
            className: "tab-separator",
            style: {
              position: "absolute",
              right: f.tabBottomCornerRadius - f.tabSeparatorHMargin - f.tabSeparatorThickness,
              top: w,
              width: f.tabSeparatorThickness,
              height: f.tabSeparatorHeight,
              borderRadius: f.tabSeparatorCornerRadius,
              background: a.tabDivider,
              zIndex: 3,
              pointerEvents: "none"
            }
          }
        ),
        /* @__PURE__ */ Y("div", { style: {
          position: "absolute",
          top: g,
          left: b,
          right: v,
          height: 16,
          display: "flex",
          alignItems: "center",
          gap: 8,
          overflow: "hidden",
          pointerEvents: "none"
        }, children: [
          /* @__PURE__ */ d("div", { style: {
            width: 16,
            height: 16,
            flexShrink: 0,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden"
          }, children: e ? /* @__PURE__ */ d("img", { src: e, width: 16, height: 16, alt: "" }) : /* @__PURE__ */ d("svg", { width: "16", height: "16", viewBox: "0 0 16 16", children: /* @__PURE__ */ d("circle", { cx: "8", cy: "8", r: "6", fill: a.toolbarIcon, opacity: "0.2" }) }) }),
          /* @__PURE__ */ d("span", { style: {
            fontSize: 12,
            fontWeight: 400,
            color: S,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            flex: 1,
            lineHeight: "16px"
          }, children: r })
        ] }),
        /* @__PURE__ */ d(
          "div",
          {
            onClick: (D) => {
              D.stopPropagation(), i?.();
            },
            className: "tab-close-btn",
            style: {
              position: "absolute",
              top: g,
              right: f.tabBottomCornerRadius + f.tabHorizontalPadding,
              width: f.tabCloseButtonSize,
              height: f.tabCloseButtonSize,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              pointerEvents: "auto"
            },
            children: /* @__PURE__ */ d(
              "svg",
              {
                width: f.tabCloseButtonSize,
                height: f.tabCloseButtonSize,
                viewBox: "0 0 16 16",
                fill: S,
                children: /* @__PURE__ */ d("path", { d: "M10.94 4L4 10.94 5.06 12 12 5.07 10.94 4ZM5.06 4L4 5.06 10.94 12 12 10.93 5.06 4Z" })
              }
            )
          }
        )
      ]
    }
  );
}
function Wt({ theme: r, onClick: e }) {
  return /* @__PURE__ */ d(
    "div",
    {
      onClick: e,
      className: "tab-strip-btn",
      style: {
        width: 28,
        height: 28,
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        alignSelf: "center",
        marginLeft: f.tabOverlap - (f.tabBottomCornerRadius - f.tabStripPadding)
      },
      children: /* @__PURE__ */ d("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: r.toolbarIcon, children: /* @__PURE__ */ d("path", { d: "M13 7.2H8.8V3H7.2v4.2H3v1.7h4.2V13h1.7V8.8H13V7.2Z" }) })
    }
  );
}
function We({ theme: r, platform: e }) {
  return /* @__PURE__ */ d(
    "div",
    {
      className: "tab-strip-btn",
      style: {
        width: 28,
        height: 28,
        borderRadius: 10,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        alignSelf: "center",
        marginRight: e === "mac" ? 4 : 0,
        marginLeft: e === "mac" ? 0 : 4,
        background: r.headerContainerBg
      },
      children: /* @__PURE__ */ d(
        "svg",
        {
          width: "14",
          height: "14",
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: r.toolbarIcon,
          strokeWidth: "1.765",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          children: /* @__PURE__ */ d("path", { d: "M4 6l4 4 4-4" })
        }
      )
    }
  );
}
function Yt() {
  return /* @__PURE__ */ d("div", { style: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    paddingLeft: 12,
    flexShrink: 0,
    marginTop: -3,
    alignSelf: "center"
  }, children: ["#FF5F57", "#FEBC2E", "#28C840"].map((e, t) => /* @__PURE__ */ d(
    "div",
    {
      className: "traffic-light",
      style: {
        width: 14,
        height: 14,
        borderRadius: "50%",
        background: e,
        cursor: "pointer",
        flexShrink: 0
      }
    },
    t
  )) });
}
function Kt({ theme: r }) {
  const e = r.inactiveTabText, t = {
    width: f.captionButtonWidth,
    height: f.captionButtonHeight,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    flexShrink: 0
  };
  return /* @__PURE__ */ Y("div", { style: { display: "flex", alignSelf: "flex-start", flexShrink: 0 }, children: [
    /* @__PURE__ */ d("div", { style: t, className: "caption-btn caption-btn-minimize", children: /* @__PURE__ */ d("svg", { width: "10", height: "1", viewBox: "0 0 10 1", children: /* @__PURE__ */ d("rect", { width: "10", height: "1", fill: e }) }) }),
    /* @__PURE__ */ d("div", { style: t, className: "caption-btn caption-btn-maximize", children: /* @__PURE__ */ d("svg", { width: "10", height: "10", viewBox: "0 0 10 10", fill: "none", stroke: e, strokeWidth: "1", children: /* @__PURE__ */ d("rect", { x: "0.5", y: "0.5", width: "9", height: "9" }) }) }),
    /* @__PURE__ */ d("div", { style: t, className: "caption-btn caption-btn-close", children: /* @__PURE__ */ Y("svg", { width: "10", height: "10", viewBox: "0 0 10 10", stroke: e, strokeWidth: "1", children: [
      /* @__PURE__ */ d("line", { x1: "0", y1: "0", x2: "10", y2: "10" }),
      /* @__PURE__ */ d("line", { x1: "10", y1: "0", x2: "0", y2: "10" })
    ] }) })
  ] });
}
function Xt({ tabs: r, activeTabId: e, theme: t, onTabClick: n, onTabClose: a, onNewTab: o, platform: i = "mac" }) {
  const c = i === "mac";
  return /* @__PURE__ */ Y("div", { style: {
    height: f.tabStripHeight,
    background: t.tabStripBg,
    display: "flex",
    alignItems: "flex-end",
    paddingRight: c ? 4 : 0,
    overflow: "hidden",
    "--header-hover": t.inactiveTabHover
  }, children: [
    c ? /* @__PURE__ */ d(Yt, {}) : /* @__PURE__ */ d(We, { theme: t, platform: i }),
    r.map((h, p) => /* @__PURE__ */ d(
      $t,
      {
        title: h.title,
        favicon: h.favicon,
        active: h.id === e,
        nextIsActive: p < r.length - 1 && r[p + 1].id === e,
        theme: t,
        width: Math.min(f.tabStandardWidth, Math.max(f.tabMinWidth, 240)),
        onClick: () => n?.(h.id),
        onClose: () => a?.(h.id)
      },
      h.id
    )),
    /* @__PURE__ */ d(Wt, { theme: t, onClick: o }),
    /* @__PURE__ */ d("div", { style: { flex: 1, minWidth: 20, WebkitAppRegion: "drag" } }),
    c ? /* @__PURE__ */ d(We, { theme: t, platform: i }) : /* @__PURE__ */ d(Kt, { theme: t })
  ] });
}
const K = f.toolbarIconSize, Ye = f.omniboxIconSize;
function jt({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M6.88 10.75l4.19 4.19L10 16l-6-6 6-6 1.06 1.06L6.88 9.25H16v1.5Z" }) });
}
function qt({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M13.13 10.75H4v-1.5h9.13L8.94 5.06 10 4l6 6-6 6-1.06-1.06Z" }) });
}
function Zt({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M10 16c-1.67 0-3.08-.58-4.25-1.75C4.58 13.08 4 11.67 4 10c0-1.67.58-3.08 1.75-4.25C6.92 4.58 8.33 4 10 4c.9 0 1.74.19 2.51.56.77.38 1.43.88 1.99 1.5V4H16v5h-5V7.5h2.73a4.44 4.44 0 00-1.58-1.46A4.33 4.33 0 0010 5.5c-1.25 0-2.31.44-3.19 1.31S5.5 8.75 5.5 10c0 1.25.44 2.31 1.31 3.19C7.69 14.06 8.75 14.5 10 14.5c1.17 0 2.17-.39 3-1.16a4.43 4.43 0 001.44-2.84h1.54c-.12 1.56-.76 2.86-1.9 3.92C12.95 15.47 11.58 16 10 16Z" }) });
}
function Gt({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M5.5 15.5h2v-5h5v5h2V8.25L10 4.88 5.5 8.25ZM4 17V7.5L10 3l6 4.5V17h-5v-5H9v5Z" }) });
}
function Jt({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: Ye, height: Ye, viewBox: "0 0 16 16", fill: r, children: /* @__PURE__ */ d("path", { d: "M11.66 13.77c-.69 0-1.28-.24-1.75-.71a2.38 2.38 0 01-.72-1.75c0-.69.24-1.28.72-1.75.48-.48 1.06-.72 1.75-.72.69 0 1.27.24 1.75.72a2.39 2.39 0 01.72 1.75c0 .69-.24 1.27-.72 1.75a2.39 2.39 0 01-1.75.71zm0-1.34c.31 0 .58-.11.8-.33a1.1 1.1 0 00.33-.8c0-.31-.11-.58-.33-.8a1.09 1.09 0 00-.8-.33c-.31 0-.58.11-.8.33a1.09 1.09 0 00-.33.8c0 .31.11.58.33.8.22.22.49.33.8.33zm-9.16-.44v-1.38h5.49v1.38zm1.83-4.83a2.38 2.38 0 01-1.75-.72 2.39 2.39 0 01-.72-1.75c0-.69.24-1.27.72-1.75a2.39 2.39 0 011.75-.71c.69 0 1.28.24 1.75.71.48.48.72 1.06.72 1.75 0 .69-.24 1.28-.72 1.75-.48.48-1.06.72-1.75.72zm0-1.34c.31 0 .58-.11.8-.33.22-.22.33-.48.33-.8 0-.31-.11-.58-.33-.8a1.1 1.1 0 00-.8-.33c-.31 0-.58.11-.8.33a1.1 1.1 0 00-.33.8c0 .31.11.58.33.8.22.22.49.33.8.33zm3.67-.44V4h5.49v1.38Z" }) });
}
function Qt({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: f.omniboxTrailingIcon, height: f.omniboxTrailingIcon, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M7.33 13.9 10 12.31l2.69 1.58-.71-3 2.31-1.98-3.06-.27L10 5.79 8.77 8.65l-3.06.27 2.34 1.98ZM5.06 17l1.31-5.54L2 7.73l5.75-.5L10 2l2.25 5.25 5.75.48-4.37 3.73L14.94 17 10 14.06Z" }) });
}
function er({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M4.5 17c-.41 0-.77-.15-1.06-.44A1.44 1.44 0 013 15.5V12a2.12 2.12 0 001.42-.61A1.88 1.88 0 005 10a1.88 1.88 0 00-.58-1.39A2.12 2.12 0 003 8V4.5c0-.41.15-.77.44-1.06A1.44 1.44 0 014.5 3H8c0-.56.19-1.03.58-1.42A1.93 1.93 0 0110 1c.56 0 1.03.19 1.42.58.39.39.58.86.58 1.42h3.5c.41 0 .77.15 1.06.44.29.29.44.65.44 1.06V8a1.94 1.94 0 011.42.58c.39.39.58.86.58 1.42 0 .56-.19 1.03-.58 1.42A1.94 1.94 0 0117 12v3.5c0 .41-.15.77-.44 1.06a1.44 1.44 0 01-1.06.44Zm0-1.5h11v-11h-11v2.33a3.23 3.23 0 011.47 1.28c.35.58.53 1.21.53 1.89 0 .7-.18 1.33-.53 1.91A3.12 3.12 0 014.5 13.17ZM10 10Z" }) });
}
function tr({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M10 6c.83 0 1.5-.68 1.5-1.5 0-.82-.67-1.5-1.5-1.5-.83 0-1.5.68-1.5 1.5 0 .82.67 1.5 1.5 1.5zm0 2.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm0 5.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5Z" }) });
}
function rr({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: K, height: K, viewBox: "0 0 20 20", fill: r, fillRule: "nonzero", children: /* @__PURE__ */ d("path", { d: "M4.94 14.06a8.24 8.24 0 0 1 2.41-1.18A9.14 9.14 0 0 1 10 12.5c.92 0 1.8.13 2.66.39a8.24 8.24 0 0 1 2.41 1.18 5.78 5.78 0 0 0 1.08-1.89A6.64 6.64 0 0 0 16.5 10c0-1.8-.63-3.34-1.9-4.6C13.33 4.13 11.8 3.5 10 3.5c-1.8 0-3.34.63-4.6 1.9C4.13 6.66 3.5 8.2 3.5 10c0 .75.12 1.47.36 2.17a5.78 5.78 0 0 0 1.08 1.9ZM10 11.5a2.9 2.9 0 0 1-2.12-.87A2.9 2.9 0 0 1 7 8.5c0-.83.29-1.54.88-2.12A2.9 2.9 0 0 1 10 5.5c.83 0 1.54.29 2.13.88.58.58.88 1.29.88 2.13 0 .83-.29 1.54-.87 2.13A2.9 2.9 0 0 1 10 11.5Zm0 6.5a7.8 7.8 0 0 1-3.11-.62 8.07 8.07 0 0 1-2.55-1.72 8.07 8.07 0 0 1-1.72-2.55A7.8 7.8 0 0 1 2 9.99c0-1.1.21-2.14.63-3.1a8.12 8.12 0 0 1 1.72-2.54c.73-.73 1.58-1.3 2.55-1.72A7.8 7.8 0 0 1 10.01 2c1.11 0 2.14.21 3.11.63a8.12 8.12 0 0 1 2.54 1.72c.73.73 1.3 1.58 1.72 2.55.42.97.63 2 .63 3.11a7.8 7.8 0 0 1-.62 3.11 8.07 8.07 0 0 1-1.72 2.55c-.73.73-1.58 1.3-2.55 1.72a7.75 7.75 0 0 1-3.1.63ZM10 16.5c.72 0 1.42-.11 2.08-.34a6.62 6.62 0 0 0 1.88-1.01 7.36 7.36 0 0 0-1.89-.85A7.31 7.31 0 0 0 10 14c-.71 0-1.4.09-2.07.28-.67.19-1.3.48-1.88.86a6.62 6.62 0 0 0 1.88 1.01c.66.23 1.36.34 2.08.34Zm0-6.5c.42 0 .77-.14 1.06-.44.29-.29.44-.64.44-1.06 0-.42-.14-.77-.44-1.06A1.44 1.44 0 0 0 10 7c-.42 0-.77.14-1.06.44A1.44 1.44 0 0 0 8.5 8.5c0 .42.14.77.44 1.06.29.29.64.44 1.06.44Z" }) });
}
function Ke({ children: r, className: e, background: t }) {
  return /* @__PURE__ */ d(
    "div",
    {
      className: `omnibox-action ${e || ""}`,
      style: {
        width: 24,
        height: 24,
        borderRadius: f.omniboxChildRadius,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        transition: "background 0.15s",
        background: t || "transparent"
      },
      children: r
    }
  );
}
function ie({ children: r, disabled: e, style: t }) {
  return /* @__PURE__ */ d(
    "div",
    {
      className: "toolbar-btn",
      style: {
        width: f.toolbarButtonHeight,
        height: f.toolbarButtonHeight,
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: e ? "default" : "pointer",
        opacity: e ? 0.38 : 1,
        transition: "background 0.15s",
        flexShrink: 0,
        ...t
      },
      children: r
    }
  );
}
function nr({ url: r = "https://www.google.com", theme: e }) {
  const t = e.toolbarIcon, n = f.toolbarElementPadding, a = f.toolbarStandardSpacing;
  return /* @__PURE__ */ Y("div", { style: {
    height: f.toolbarButtonHeight + f.toolbarInteriorMarginV * 2,
    background: e.toolbar,
    display: "flex",
    alignItems: "center",
    paddingLeft: f.toolbarInteriorMarginH,
    paddingRight: f.toolbarInteriorMarginH,
    "--omnibox-action-hover": e.omniboxActionHover,
    "--toolbar-btn-hover": e.toolbarBtnHover
  }, children: [
    /* @__PURE__ */ d(ie, { disabled: !0, children: /* @__PURE__ */ d(jt, { color: t }) }),
    /* @__PURE__ */ d(ie, { disabled: !0, style: { marginLeft: n }, children: /* @__PURE__ */ d(qt, { color: t }) }),
    /* @__PURE__ */ d(ie, { style: { marginLeft: n }, children: /* @__PURE__ */ d(Zt, { color: t }) }),
    /* @__PURE__ */ d(ie, { style: { marginLeft: n }, children: /* @__PURE__ */ d(Gt, { color: t }) }),
    /* @__PURE__ */ Y(
      "div",
      {
        className: "omnibox",
        style: {
          flex: 1,
          height: f.omniboxHeight,
          borderRadius: f.omniboxBorderRadius,
          background: e.omniboxBg,
          display: "flex",
          alignItems: "center",
          paddingLeft: f.omniboxLeadingEdgePadding,
          paddingRight: f.omniboxTrailingEdgePadding,
          marginLeft: a,
          marginRight: a,
          cursor: "text",
          transition: "background 0.15s"
        },
        children: [
          /* @__PURE__ */ d(Ke, { background: e.activeTabBg, children: /* @__PURE__ */ d(Jt, { color: t }) }),
          /* @__PURE__ */ d("span", { style: {
            flex: 1,
            fontSize: 14,
            color: e.omniboxText,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            userSelect: "none",
            paddingLeft: f.omniboxTextLeftPadding,
            paddingRight: 2
          }, children: r }),
          /* @__PURE__ */ d(Ke, { children: /* @__PURE__ */ d(Qt, { color: t }) })
        ]
      }
    ),
    /* @__PURE__ */ d(ie, { children: /* @__PURE__ */ d(er, { color: t }) }),
    /* @__PURE__ */ d("div", { style: {
      width: f.toolbarDividerWidth,
      height: f.toolbarDividerHeight,
      borderRadius: f.toolbarDividerCornerRadius,
      background: e.separator,
      flexShrink: 0,
      marginLeft: f.toolbarDividerSpacing,
      marginRight: f.toolbarDividerSpacing
    } }),
    /* @__PURE__ */ d(ie, { children: /* @__PURE__ */ d(rr, { color: t }) }),
    /* @__PURE__ */ d(ie, { style: { marginLeft: n }, children: /* @__PURE__ */ d(tr, { color: t }) })
  ] });
}
const ee = f.bookmarkBarFaviconSize, ge = f.toolbarIconSize, Re = f.bookmarkBarButtonHeight / 2;
function ar({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: ge, height: ge, viewBox: "0 0 20 20", fill: r, fillRule: "nonzero", style: { flexShrink: 0 }, children: /* @__PURE__ */ d("path", { d: "M3.5 16c-.4 0-.75-.15-1.05-.45-.3-.3-.45-.65-.45-1.05v-9c0-.41.15-.77.45-1.06A1.45 1.45 0 013.5 4H8l2 2h6.5c.41 0 .77.15 1.06.44.29.29.44.65.44 1.06v7c0 .4-.15.75-.44 1.05-.29.3-.64.45-1.06.45H3.5zm0-1.5h13v-7H9.38l-2-2H3.5v9zm0 0v-9 9z" }) });
}
function or({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: ge, height: ge, viewBox: "0 0 20 20", fill: r, fillRule: "nonzero", style: { flexShrink: 0 }, children: /* @__PURE__ */ d("path", { d: "M3 9V3h6v6H3zm0 8v-6h6v6H3zm8-8V3h6v6h-6zm0 8v-6h6v6h-6zM4.5 7.5h3v-3h-3v3zm8 0h3v-3h-3v3zm0 8h3v-3h-3v3zm-8 0h3v-3h-3v3z" }) });
}
function ir({ color: r }) {
  return /* @__PURE__ */ d("svg", { width: ee, height: ee, viewBox: "0 0 16 16", fill: r, style: { flexShrink: 0 }, children: /* @__PURE__ */ d("path", { d: "M3.15 11.85l-1.06-1.06L6.24 6.64 2.09 2.49l1.06-1.06L8.36 6.64zM8.7 11.85L7.64 10.79l4.15-4.15L7.64 2.49 8.7 1.43l5.21 5.21z" }) });
}
let ve;
function sr(r) {
  return ve || (ve = document.createElement("canvas").getContext("2d"), ve.font = '400 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'), ve.measureText(r).width;
}
function Be(r) {
  const e = sr(r.label), t = r.isFolder ? ge : ee, n = f.bookmarkBarImageLabelSpacing, a = f.bookmarkBarButtonInset * 2;
  return Math.min(Math.ceil(t + n + e + a), f.bookmarkBarMaxButtonWidth);
}
function Xe({ label: r, favicon: e, isFolder: t, theme: n, style: a }) {
  return /* @__PURE__ */ Y(
    "div",
    {
      className: "bookmark-btn",
      style: {
        height: f.bookmarkBarButtonHeight,
        maxWidth: f.bookmarkBarMaxButtonWidth,
        paddingLeft: f.bookmarkBarButtonInset,
        paddingRight: f.bookmarkBarButtonInset,
        borderRadius: Re,
        display: "inline-flex",
        alignItems: "center",
        gap: f.bookmarkBarImageLabelSpacing,
        cursor: "pointer",
        flexShrink: 0,
        transition: "background 0.15s",
        boxSizing: "border-box",
        ...a
      },
      children: [
        t ? /* @__PURE__ */ d(ar, { color: n.toolbarIcon }) : e ? /* @__PURE__ */ d(
          "img",
          {
            src: e,
            width: ee,
            height: ee,
            style: { borderRadius: 2, flexShrink: 0 },
            draggable: !1
          }
        ) : /* @__PURE__ */ d("svg", { width: ee, height: ee, viewBox: "0 0 16 16", style: { flexShrink: 0 }, children: /* @__PURE__ */ d("circle", { cx: "8", cy: "8", r: "7", fill: n.toolbarIcon, opacity: "0.25" }) }),
        /* @__PURE__ */ d("span", { style: {
          fontSize: 12,
          fontWeight: 400,
          color: n.toolbarText,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          lineHeight: "16px",
          userSelect: "none"
        }, children: r })
      ]
    }
  );
}
function je({ theme: r }) {
  return /* @__PURE__ */ d("div", { style: {
    width: f.bookmarkBarSeparatorThickness,
    height: f.toolbarDividerHeight,
    borderRadius: f.toolbarDividerCornerRadius,
    background: r.frame,
    flexShrink: 0,
    marginLeft: f.bookmarkBarSeparatorPadding,
    marginRight: f.bookmarkBarSeparatorPadding
  } });
}
function cr({ bookmarks: r = [], theme: e }) {
  const t = st(null), [n, a] = ct(r.length), o = f.bookmarkBarButtonHeight, i = ut(() => {
    if (!t.current) return;
    const h = t.current.offsetWidth, p = Be({ label: "All Bookmarks", isFolder: !0 }), y = f.bookmarkBarSeparatorThickness + f.bookmarkBarSeparatorPadding * 2, S = o + y, b = f.bookmarkBarLeadingMargin + f.bookmarkBarTrailingMargin + S + y + p, v = f.bookmarkBarButtonInset * 2 + ee;
    let g = h - b, m = 0, P = 0;
    for (let w = 0; w < r.length; w++) {
      const D = Be(r[w]), H = w > 0 ? f.bookmarkBarButtonPadding : 0, M = D + H;
      if (m + M > g) {
        g = h - b - v - f.bookmarkBarButtonPadding, m = 0, P = 0;
        for (let E = 0; E < r.length; E++) {
          const O = Be(r[E]), I = E > 0 ? f.bookmarkBarButtonPadding : 0;
          if (m + O + I > g) break;
          m += O + I, P++;
        }
        a(P);
        return;
      }
      m += M, P++;
    }
    a(P);
  }, [r, o]);
  lt(() => {
    if (i(), !t.current) return;
    const h = new ResizeObserver(i);
    return h.observe(t.current), () => h.disconnect();
  }, [i]);
  const c = n < r.length;
  return /* @__PURE__ */ Y(
    "div",
    {
      ref: t,
      style: {
        height: f.bookmarkBarHeight,
        background: e.toolbar,
        display: "flex",
        alignItems: "center",
        paddingLeft: f.bookmarkBarLeadingMargin,
        paddingRight: f.bookmarkBarTrailingMargin,
        "--toolbar-btn-hover": e.toolbarBtnHover
      },
      children: [
        /* @__PURE__ */ d(
          "div",
          {
            className: "bookmark-btn",
            style: {
              width: o,
              height: f.bookmarkBarButtonHeight,
              borderRadius: Re,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
              transition: "background 0.15s"
            },
            children: /* @__PURE__ */ d(or, { color: e.toolbarIcon })
          }
        ),
        /* @__PURE__ */ d(je, { theme: e }),
        r.slice(0, n).map((h, p) => /* @__PURE__ */ d(
          Xe,
          {
            label: h.label,
            favicon: h.favicon,
            isFolder: h.isFolder,
            theme: e,
            style: p > 0 ? { marginLeft: f.bookmarkBarButtonPadding } : void 0
          },
          h.id
        )),
        c && /* @__PURE__ */ d(
          "div",
          {
            className: "bookmark-btn",
            style: {
              width: f.bookmarkBarButtonInset * 2 + ee,
              height: f.bookmarkBarButtonHeight,
              borderRadius: Re,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
              transition: "background 0.15s",
              marginLeft: f.bookmarkBarButtonPadding
            },
            children: /* @__PURE__ */ d(ir, { color: e.toolbarIcon })
          }
        ),
        /* @__PURE__ */ d("div", { style: { flex: 1 } }),
        /* @__PURE__ */ d(je, { theme: e }),
        /* @__PURE__ */ d(
          Xe,
          {
            label: "All Bookmarks",
            isFolder: !0,
            theme: e
          }
        )
      ]
    }
  );
}
function ur({ color: r }) {
  const e = f.sidePanelHeaderIconSize;
  return /* @__PURE__ */ d("svg", { width: e, height: e, viewBox: "0 0 20 20", fill: r, children: /* @__PURE__ */ d("path", { d: "M6.06 15L5 13.94 8.94 10 5 6.06 6.06 5 10 8.94 13.94 5 15 6.06 11.06 10 15 13.94 13.94 15 10 11.06Z" }) });
}
function lr({ title: r = "Side Panel", theme: e, onClose: t, children: n }) {
  const a = f.sidePanelBorderPadding, o = f.sidePanelContentCornerRadius;
  return /* @__PURE__ */ Y("div", { style: {
    width: f.sidePanelContentWidth,
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    background: e.toolbar,
    "--toolbar-btn-hover": e.toolbarBtnHover
  }, children: [
    /* @__PURE__ */ Y("div", { style: {
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      height: f.sidePanelHeaderHeight,
      paddingLeft: a + 8,
      paddingRight: a + f.sidePanelHeaderMarginH
    }, children: [
      /* @__PURE__ */ d("span", { style: {
        flex: 1,
        fontSize: 13,
        fontWeight: 500,
        color: e.toolbarText,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        userSelect: "none"
      }, children: r }),
      /* @__PURE__ */ d(
        "div",
        {
          onClick: t,
          className: "side-panel-close-btn",
          style: {
            width: f.sidePanelHeaderButtonSize,
            height: f.sidePanelHeaderButtonSize,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "background 0.15s"
          },
          children: /* @__PURE__ */ d(ur, { color: e.toolbarIcon })
        }
      )
    ] }),
    /* @__PURE__ */ d("div", { style: {
      flex: 1,
      minHeight: 0,
      display: "flex",
      flexDirection: "column",
      paddingLeft: a,
      paddingRight: a,
      paddingBottom: a
    }, children: /* @__PURE__ */ d("div", { style: {
      flex: 1,
      minHeight: 0,
      borderRadius: o,
      background: "#FFFFFF",
      border: `1px solid ${e.separator}`,
      overflow: "auto"
    }, children: n }) })
  ] });
}
function mr({
  tabs: r,
  activeTabId: e,
  theme: t,
  url: n,
  children: a,
  width: o = 1280,
  height: i = 800,
  platform: c = "mac",
  onTabClick: h,
  onTabClose: p,
  onNewTab: y,
  sidePanel: S = !1,
  sidePanelContent: b,
  sidePanelTitle: v,
  onSidePanelClose: g,
  showBookmarkBar: m = !1,
  bookmarks: P = []
}) {
  return /* @__PURE__ */ Y("div", { style: {
    width: o,
    height: i,
    borderRadius: c === "mac" ? 26 : 8,
    overflow: "hidden",
    boxShadow: "0 8px 32px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.12)",
    display: "flex",
    flexDirection: "column",
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontSize: 13
  }, children: [
    /* @__PURE__ */ d(
      Xt,
      {
        tabs: r,
        activeTabId: e,
        theme: t,
        onTabClick: h,
        onTabClose: p,
        onNewTab: y,
        platform: c
      }
    ),
    /* @__PURE__ */ d("div", { style: { marginTop: -f.tabstripToolbarOverlap }, children: /* @__PURE__ */ d(nr, { url: n, theme: t }) }),
    m && /* @__PURE__ */ d(cr, { bookmarks: P, theme: t }),
    /* @__PURE__ */ Y("div", { style: { flex: 1, display: "flex", overflow: "hidden", background: t.toolbar }, children: [
      /* @__PURE__ */ d("div", { style: {
        flex: 1,
        background: "#FFFFFF",
        overflow: "auto",
        borderTop: `1px solid ${t.separator}`,
        ...S ? {
          borderRight: `1px solid ${t.separator}`,
          borderTopRightRadius: 8
        } : {}
      }, children: a }),
      S && /* @__PURE__ */ d(
        lr,
        {
          title: v,
          theme: t,
          onClose: g,
          children: b
        }
      )
    ] })
  ] });
}
export {
  cr as ChromeBookmarkBar,
  lr as ChromeSidePanel,
  $t as ChromeTab,
  Xt as ChromeTabStrip,
  nr as ChromeToolbar,
  mr as ChromeWindow,
  rt as createChromeTheme,
  pr as dark,
  f as dims,
  fr as light
};
