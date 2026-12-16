class Solution {
    public int solve(int[] qualifications, int[][] applications) {
        int n = qualifications.length;
        int top = Integer.MIN_VALUE;
        for (int q : qualifications) top = Math.max(top, q);
        int roots = 0;
        long total = 0;
        for (int v = 0; v < n; v++) {
            if (qualifications[v] == top) {
                roots++;
                continue;
            }
            int cheapest = -1;
            for (int[] app : applications) {
                if (app[1] == v && (cheapest == -1 || app[2] < cheapest)) cheapest = app[2];
            }
            if (cheapest == -1) return -1;
            total += cheapest;
        }
        if (roots > 1) return -1;
        return (int) total;
    }
}
