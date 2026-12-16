class Solution {
    public int solve(int n, int limit) {
        int count = 0;
        for (int x = 0; x <= Math.min(n, limit); x++) {
            int rest = n - x;
            int lo = Math.max(0, rest - limit);
            int hi = Math.min(limit, rest);
            if (lo <= hi) count += hi - lo + 1;
        }
        return count;
    }
}
