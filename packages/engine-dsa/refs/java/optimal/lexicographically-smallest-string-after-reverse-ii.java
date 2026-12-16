class Solution {
    static final long M = 67108859L, B = 131;
    String t; long[] h, pw;
    long seg(int from, int len) { return ((h[from + len] - h[from] * pw[len] % M) % M + M) % M; }
    long pre(int[] c, int len) { return len <= c[1] ? seg(c[0], len) : (seg(c[0], c[1]) * pw[len - c[1]] + seg(c[2], len - c[1])) % M; }
    char at(int[] c, int x) { return x < c[1] ? t.charAt(c[0] + x) : t.charAt(c[2] + x - c[1]); }
    public String solve(String s) {
        int n = s.length();
        t = s + new StringBuilder(s).reverse();
        h = new long[2 * n + 1]; pw = new long[2 * n + 1]; pw[0] = 1;
        for (int i = 0; i < 2 * n; i++) { h[i + 1] = (h[i] * B + t.charAt(i)) % M; pw[i + 1] = pw[i] * B % M; }
        int[] best = { 0, n, n, 0 };
        for (int k = 1; k <= n; k++) {
            int[][] cands = { { 2 * n - k, k, k, n - k }, { 0, n - k, n, k } };
            for (int[] c : cands) {
                if (at(c, 0) > at(best, 0)) continue;
                int lo = 0, hi = n;
                while (lo < hi) {
                    int mid = (lo + hi + 1) >> 1;
                    if (pre(best, mid) == pre(c, mid)) lo = mid; else hi = mid - 1;
                }
                if (lo == n) continue;
                if (at(c, lo) < at(best, lo)) best = c;
            }
        }
        return t.substring(best[0], best[0] + best[1]) + t.substring(best[2], best[2] + best[3]);
    }
}
