class Solution {
    public int solve(int n) {
        return steps(n);
    }

    private int steps(int rest) {
        if (rest == 0) return 0;
        int best = Integer.MAX_VALUE;
        int x = rest;
        while (x > 0) {
            int d = x % 10;
            x /= 10;
            if (d > 0) best = Math.min(best, 1 + steps(rest - d));
        }
        return best;
    }
}
