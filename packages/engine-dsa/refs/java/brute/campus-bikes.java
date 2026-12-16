import java.util.*;

class Solution {
    public int[] solve(int[][] workers, int[][] bikes) {
        int n = workers.length, m = bikes.length;
        int[] answer = new int[n];
        Arrays.fill(answer, -1);
        boolean[] taken = new boolean[m];
        for (int round = 0; round < n; round++) {
            int bestD = Integer.MAX_VALUE, bestI = -1, bestJ = -1;
            for (int i = 0; i < n; i++) {
                if (answer[i] != -1) continue;
                for (int j = 0; j < m; j++) {
                    if (taken[j]) continue;
                    int d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
                    if (d < bestD) { bestD = d; bestI = i; bestJ = j; }
                }
            }
            answer[bestI] = bestJ;
            taken[bestJ] = true;
        }
        return answer;
    }
}
