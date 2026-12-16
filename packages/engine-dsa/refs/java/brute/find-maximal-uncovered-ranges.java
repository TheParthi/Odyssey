import java.util.*;

class Solution {
    public int[][] solve(int n, int[][] ranges) {
        boolean[] covered = new boolean[n];
        for (int[] r : ranges) for (int p = r[0]; p <= r[1]; p++) covered[p] = true;
        List<int[]> out = new ArrayList<>();
        int start = -1;
        for (int p = 0; p < n; p++) {
            if (!covered[p] && start == -1) start = p;
            if (covered[p] && start != -1) { out.add(new int[]{start, p - 1}); start = -1; }
        }
        if (start != -1) out.add(new int[]{start, n - 1});
        return out.toArray(new int[0][]);
    }
}
