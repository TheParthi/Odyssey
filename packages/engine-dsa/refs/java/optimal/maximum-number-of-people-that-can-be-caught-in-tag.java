import java.util.*;

class Solution {
    public int solve(int[] team, int dist) {
        int count = 0, j = 0, n = team.length;
        for (int i = 0; i < n; i++) {
            if (team[i] == 1) {
                while (j < n && (team[j] == 1 || j < i - dist)) j++;
                if (j < n && j <= i + dist) { count++; j++; }
            }
        }
        return count;
    }
}
