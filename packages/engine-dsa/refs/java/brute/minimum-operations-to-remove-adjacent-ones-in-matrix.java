import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        List<int[]> ones = new ArrayList<>();
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++)
                if (grid[r][c] == 1) ones.add(new int[]{r, c});
        int k = ones.size();
        List<int[]> pairs = new ArrayList<>();
        for (int i = 0; i < k; i++)
            for (int j = i + 1; j < k; j++)
                if (Math.abs(ones.get(i)[0] - ones.get(j)[0]) + Math.abs(ones.get(i)[1] - ones.get(j)[1]) == 1)
                    pairs.add(new int[]{i, j});
        int best = k;
        for (long mask = 0; mask < (1L << k); mask++) {
            int size = Long.bitCount(mask);
            if (size >= best) continue;
            boolean ok = true;
            for (int[] p : pairs)
                if (((mask >> p[0]) & 1) == 0 && ((mask >> p[1]) & 1) == 0) { ok = false; break; }
            if (ok) best = size;
        }
        return best;
    }
}
