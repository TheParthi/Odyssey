class Solution {
    public int solve(int[][] edges) {
        int n = edges.length;
        int best = 0;
        for (int mask = 0; mask < (1 << (n - 1)); mask++) {
            boolean[] used = new boolean[n];
            boolean ok = true;
            int sum = 0;
            for (int e = 1; e < n && ok; e++) {
                if (((mask >> (e - 1)) & 1) == 1) {
                    if (used[e] || used[edges[e][0]]) ok = false;
                    used[e] = true;
                    used[edges[e][0]] = true;
                    sum += edges[e][1];
                }
            }
            if (ok && sum > best) best = sum;
        }
        return best;
    }
}
