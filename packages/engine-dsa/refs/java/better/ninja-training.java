import java.util.*;

class Solution {
    private int[][] points, memo;

    private int best(int day, int last) {
        if (day < 0) return 0;
        if (memo[day][last] != -1) return memo[day][last];
        int most = 0;
        for (int task = 0; task < 3; task++) {
            if (task != last) most = Math.max(most, points[day][task] + best(day - 1, task));
        }
        memo[day][last] = most;
        return most;
    }

    public int solve(int[][] points) {
        this.points = points;
        memo = new int[points.length][4];
        for (int[] row : memo) Arrays.fill(row, -1);
        return best(points.length - 1, 3);
    }
}
