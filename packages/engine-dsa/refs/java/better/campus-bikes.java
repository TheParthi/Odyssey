import java.util.*;

class Solution {
    public int[] solve(int[][] workers, int[][] bikes) {
        int n = workers.length, m = bikes.length, left = n;
        List<int[]> pairs = new ArrayList<>();
        for (int i = 0; i < n; i++)
            for (int j = 0; j < m; j++)
                pairs.add(new int[] {Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]), i, j});
        pairs.sort((x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : x[1] != y[1] ? Integer.compare(x[1], y[1]) : Integer.compare(x[2], y[2]));
        int[] answer = new int[n];
        Arrays.fill(answer, -1);
        boolean[] taken = new boolean[m];
        for (int p = 0; p < pairs.size() && left > 0; p++) {
            int[] q = pairs.get(p);
            if (answer[q[1]] == -1 && !taken[q[2]]) { answer[q[1]] = q[2]; taken[q[2]] = true; left--; }
        }
        return answer;
    }
}
