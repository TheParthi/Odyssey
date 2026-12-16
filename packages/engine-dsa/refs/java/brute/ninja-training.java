import java.util.*;

class Solution {
    private int[][] points;

    private int best(int day, int last) {
        if (day < 0) return 0;
        int most = 0;
        for (int task = 0; task < 3; task++) {
            if (task != last) most = Math.max(most, points[day][task] + best(day - 1, task));
        }
        return most;
    }

    public int solve(int[][] points) {
        this.points = points;
        return best(points.length - 1, 3);
    }
}
