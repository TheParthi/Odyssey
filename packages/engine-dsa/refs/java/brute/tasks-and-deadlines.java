class Solution {
    private int[][] tasks;
    private boolean[] used;
    private long best;

    public int solve(int[][] tasks) {
        this.tasks = tasks;
        used = new boolean[tasks.length];
        best = Long.MIN_VALUE;
        go(0, 0, 0);
        return (int) best;
    }

    private void go(int count, long time, long score) {
        int n = tasks.length;
        if (count == n) {
            best = Math.max(best, score);
            return;
        }
        for (int i = 0; i < n; i++) {
            if (!used[i]) {
                used[i] = true;
                go(count + 1, time + tasks[i][0], score + tasks[i][1] - time - tasks[i][0]);
                used[i] = false;
            }
        }
    }
}
