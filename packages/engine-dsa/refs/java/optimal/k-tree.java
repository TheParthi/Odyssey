class Solution {
    public int solve(int n, int k, int d) {
        final long MOD = 1000000007L;
        long[] all = new long[n + 1], light = new long[n + 1];
        all[0] = light[0] = 1;
        for (int s = 1; s <= n; s++) {
            for (int w = 1; w <= k && w <= s; w++) {
                all[s] = (all[s] + all[s - w]) % MOD;
                if (w < d) light[s] = (light[s] + light[s - w]) % MOD;
            }
        }
        return (int) ((all[n] - light[n] + MOD) % MOD);
    }
}
