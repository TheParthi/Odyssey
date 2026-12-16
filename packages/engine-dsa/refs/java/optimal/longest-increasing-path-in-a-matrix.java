class Solution {
    private int[][] m, memo;
    private int rows, cols;
    private static final int[][] MOVES = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    private int walk(int r, int c) {
        if (memo[r][c] != 0) return memo[r][c];
        int longest = 1;
        for (int[] mv : MOVES) {
            int nr = r + mv[0], nc = c + mv[1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && m[nr][nc] > m[r][c]) longest = Math.max(longest, 1 + walk(nr, nc));
        }
        return memo[r][c] = longest;
    }

    public int solve(int[][] matrix) {
        m = matrix; rows = matrix.length; cols = matrix[0].length;
        memo = new int[rows][cols];
        int best = 0;
        for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) best = Math.max(best, walk(i, j));
        return best;
    }
}
