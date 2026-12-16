class Solution {
    public int solve(int n) {
        long[] cost = new long[n + 1];
        for (int x = 2; x <= n; x++) {
            cost[x] = -1;
            for (int a = 1; a < x; a++) {
                long here = (long) a * (x - a) + cost[a] + cost[x - a];
                if (cost[x] < 0 || here < cost[x]) cost[x] = here;
            }
        }
        return (int) cost[n];
    }
}
