class Solution {
    public int solve(int[] prices) {
        int n = prices.length;
        long[] f = new long[n];
        for (int i = n - 1; i >= 0; i--) {
            if (2L * i + 2 >= n) {
                f[i] = prices[i];
                continue;
            }
            long best = f[i + 1];
            for (int j = i + 2; j <= 2 * i + 2; j++) {
                if (f[j] < best) best = f[j];
            }
            f[i] = prices[i] + best;
        }
        return (int) f[0];
    }
}
