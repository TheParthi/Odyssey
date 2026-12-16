class Solution {
    public boolean solve(int n) {
        long sq = (long) n * n, p = 1;
        for (int rest = n; rest > 0; rest /= 10) p *= 10;
        return sq % p == n;
    }
}
