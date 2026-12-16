class Solution {
    private int c0, d0;
    private int[][] specials;

    public int solve(int n, int c0, int d0, int[][] specials) {
        this.c0 = c0;
        this.d0 = d0;
        this.specials = specials;
        return best(0, n);
    }

    private int best(int t, int left) {
        if (t == specials.length) return (left / c0) * d0;
        int a = specials[t][0], b = specials[t][1], c = specials[t][2], d = specials[t][3];
        int res = 0;
        for (int k = 0; k * b <= a && k * c <= left; k++) {
            res = Math.max(res, k * d + best(t + 1, left - k * c));
        }
        return res;
    }
}
