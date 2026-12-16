import java.util.*;

class Solution {
    public int solve(int[] team, int dist) {
        int n = team.length;
        boolean[] taken = new boolean[n];
        int count = 0;
        for (int i = 0; i < n; i++) {
            if (team[i] == 1) {
                int from = Math.max(0, i - dist);
                int to = Math.min(n - 1, i + dist);
                for (int j = from; j <= to; j++) {
                    if (team[j] == 0 && !taken[j]) {
                        taken[j] = true;
                        count++;
                        break;
                    }
                }
            }
        }
        return count;
    }
}
