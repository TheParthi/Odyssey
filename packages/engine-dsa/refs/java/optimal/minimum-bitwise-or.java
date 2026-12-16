class Solution {
    public int solve(int[][] grid) {
        int maxVal = 0;
        for (int[] row : grid) for (int x : row) maxVal = Math.max(maxVal, x);
        int bits = 0;
        while ((1L << bits) <= maxVal) bits++;
        int ans = (int) ((1L << bits) - 1);
        for (int b = bits - 1; b >= 0; b--) {
            int trial = ans & ~(1 << b);
            boolean allRows = true;
            for (int[] row : grid) {
                boolean rowOk = false;
                for (int x : row) if ((x | trial) == trial) { rowOk = true; break; }
                if (!rowOk) { allRows = false; break; }
            }
            if (allRows) ans = trial;
        }
        return ans;
    }
}
