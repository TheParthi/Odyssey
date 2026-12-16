class Solution {
    public int solve(int[][] days) {
        int a = days[0][0], b = days[0][1], c = days[0][2];
        for (int d = 1; d < days.length; d++) {
            int na = days[d][0] + Math.max(b, c);
            int nb = days[d][1] + Math.max(a, c);
            int nc = days[d][2] + Math.max(a, b);
            a = na; b = nb; c = nc;
        }
        return Math.max(a, Math.max(b, c));
    }
}
