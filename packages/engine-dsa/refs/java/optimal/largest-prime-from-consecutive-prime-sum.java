class Solution {
    public int solve(int n) {
        boolean[] composite = new boolean[n + 1];
        for (long p = 2; p * p <= n; p++) {
            if (composite[(int) p]) continue;
            for (long m = p * p; m <= n; m += p) composite[(int) m] = true;
        }
        long sum = 0;
        int best = 0;
        for (int p = 2; p <= n; p++) {
            if (composite[p]) continue;
            sum += p;
            if (sum > n) break;
            if (!composite[(int) sum]) best = (int) sum;
        }
        return best;
    }
}
