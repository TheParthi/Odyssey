class Solution {
    int[] p; int n; boolean[] killed;
    long fight(int gain) {
        if (gain == n + 1) return 0;
        long best = -1;
        for (int i = 0; i < n; i++) {
            if (!killed[i]) {
                long days = (p[i] + gain - 1L) / gain;
                killed[i] = true;
                long total = days + fight(gain + 1);
                killed[i] = false;
                if (best == -1 || total < best) best = total;
            }
        }
        return best;
    }
    public int solve(int[] power) { p = power; n = power.length; killed = new boolean[n]; return (int) fight(1); }
}
