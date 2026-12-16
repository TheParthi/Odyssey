class Solution {
    public int solve(int n, int[] batteries) {
        long total = 0;
        for (int b : batteries) total += b;
        long lo = 1, hi = total / n, best = 0;
        while (lo <= hi) {
            long mid = (lo + hi) / 2;
            long power = 0;
            for (int b : batteries) power += Math.min(b, mid);
            if (power >= n * mid) { best = mid; lo = mid + 1; }
            else hi = mid - 1;
        }
        return (int) best;
    }
}
