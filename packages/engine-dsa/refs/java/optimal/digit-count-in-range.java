class Solution {
    private long upTo(long x, int d) {
        long total = 0;
        for (long p = 1; p <= x; p *= 10) {
            long left = x / (p * 10), cur = (x / p) % 10, right = x % p;
            if (d > 0) total += left * p; else if (left > 0) total += (left - 1) * p;
            if (d == 0 && left == 0) continue;
            if (cur > d) total += p; else if (cur == d) total += right + 1;
        }
        return total;
    }

    public int solve(int d, int low, int high) {
        return (int) (upTo(high, d) - upTo((long) low - 1, d));
    }
}
