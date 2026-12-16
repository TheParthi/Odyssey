class Solution {
    public int solve(int[][] points) {
        long[] prev = new long[4];
        for (int[] day : points) {
            long[] cur = new long[4];
            for (int last = 0; last < 4; last++) {
                for (int task = 0; task < 3; task++) {
                    if (task != last) cur[last] = Math.max(cur[last], day[task] + prev[task]);
                }
            }
            prev = cur;
        }
        return (int) prev[3];
    }
}
