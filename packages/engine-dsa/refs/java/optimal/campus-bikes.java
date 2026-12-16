import java.util.*;

class Solution {
    public int[] solve(int[][] workers, int[][] bikes) {
        int n = workers.length, m = bikes.length, maxD = 18, left = n;
        List<List<int[]>> buckets = new ArrayList<>();
        for (int d = 0; d <= maxD; d++) buckets.add(new ArrayList<>());
        for (int i = 0; i < n; i++)
            for (int j = 0; j < m; j++)
                buckets.get(Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1])).add(new int[] { i, j });
        int[] answer = new int[n];
        Arrays.fill(answer, -1);
        boolean[] taken = new boolean[m];
        for (int d = 0; d <= maxD && left > 0; d++)
            for (int[] p : buckets.get(d))
                if (answer[p[0]] == -1 && !taken[p[1]]) { answer[p[0]] = p[1]; taken[p[1]] = true; left--; }
        return answer;
    }
}
