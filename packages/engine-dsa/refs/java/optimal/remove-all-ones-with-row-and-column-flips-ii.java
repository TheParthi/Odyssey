import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[] rowMask = new int[m], colMask = new int[n];
        int start = 0;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                int bit = 1 << (i * n + j);
                rowMask[i] |= bit;
                colMask[j] |= bit;
                if (grid[i][j] == 1) start |= bit;
            }
        Set<Integer> seen = new HashSet<>();
        seen.add(start);
        List<Integer> level = new ArrayList<>();
        level.add(start);
        int ops = 0;
        while (!seen.contains(0)) {
            List<Integer> next = new ArrayList<>();
            for (int mask : level)
                for (int cell = 0; cell < m * n; cell++)
                    if (((mask >> cell) & 1) == 1) {
                        int after = mask & ~(rowMask[cell / n] | colMask[cell % n]);
                        if (seen.add(after)) next.add(after);
                    }
            level = next;
            ops++;
        }
        return ops;
    }
}
