class Solution {
    public int solve(int[] dist, double hour) {
        int n = dist.length;
        long budget = Math.round(hour * 100);
        int mx = 0;
        for (int d : dist) mx = Math.max(mx, d);
        long lo = 1, hi = 100L * mx;
        int best = -1;
        while (lo <= hi) {
            long mid = (lo + hi) / 2;
            long whole = 0;
            for (int i = 0; i < n - 1; i++) whole += (dist[i] + mid - 1) / mid;
            if ((whole * mid + dist[n - 1]) * 100 <= budget * mid) {
                best = (int) mid;
                hi = mid - 1;
            } else {
                lo = mid + 1;
            }
        }
        return best;
    }
}
