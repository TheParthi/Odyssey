class Solution {
    public int solve(int[][] tasks) {
        long best = Long.MIN_VALUE;
        for (int l = 0; l < tasks.length; l++) {
            long time = 0;
            long total = 0;
            for (int r = l; r < tasks.length; r++) {
                time += tasks[r][0];
                total += tasks[r][1] - time;
                best = Math.max(best, total);
            }
        }
        return (int) best;
    }
}
