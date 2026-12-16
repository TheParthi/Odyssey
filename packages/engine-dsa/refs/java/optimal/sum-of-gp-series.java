class Solution {
    public long solve(int a, int r, int n) {
        if (r == 1) return (long) a * n;
        long power = 1, base = r;
        for (int e = n; e > 0; e /= 2) {
            if (e % 2 == 1) power *= base;
            base *= base;
        }
        return a * (power - 1) / (r - 1);
    }
}
