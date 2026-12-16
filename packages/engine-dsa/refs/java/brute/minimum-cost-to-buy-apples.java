import java.util.*;

class Solution {
    public int[] solve(int n, int[][] roads, int[] appleCost, int k) {
        long INF = Long.MAX_VALUE / 4;
        long[][] dist = new long[n][n];
        for (int i = 0; i < n; i++) {
            Arrays.fill(dist[i], INF);
            dist[i][i] = 0;
        }
        for (int[] r : roads) {
            dist[r[0]][r[1]] = r[2];
            dist[r[1]][r[0]] = r[2];
        }
        for (int via = 0; via < n; via++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (dist[i][via] + dist[via][j] < dist[i][j]) dist[i][j] = dist[i][via] + dist[via][j];
        int[] answer = new int[n];
        for (int i = 0; i < n; i++) {
            long best = Long.MAX_VALUE;
            for (int j = 0; j < n; j++) {
                if (dist[i][j] >= INF) continue;
                best = Math.min(best, appleCost[j] + (long) (k + 1) * dist[i][j]);
            }
            answer[i] = (int) best;
        }
        return answer;
    }
}
