import java.util.*;

class Solution {
    public int solve(int[] parent, int[] value) {
        int n = parent.length;
        long[] sum = new long[n];
        for (int u = 0; u < n; u++) {
            for (int a = u; a != -1; a = parent[a]) sum[a] += value[u];
        }
        int left = 0;
        for (int u = 0; u < n; u++) {
            boolean gone = false;
            for (int a = u; a != -1; a = parent[a]) {
                if (sum[a] == 0) gone = true;
            }
            if (!gone) left++;
        }
        return left;
    }
}
