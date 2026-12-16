class Solution {
    public int solve(int[][] intervals) {
        int best = 0;
        for (int i = 0; i < intervals.length; i++) {
            int busy = 0;
            for (int j = 0; j < intervals.length; j++) if (intervals[j][0] <= intervals[i][0] && intervals[i][0] < intervals[j][1]) busy++;
            best = Math.max(best, busy);
        }
        return best;
    }
}
