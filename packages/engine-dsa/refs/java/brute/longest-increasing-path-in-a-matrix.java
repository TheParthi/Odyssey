class Solution {
    int[][] m; int rows, cols;
    static final int[][] MOVES = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int walk(int r, int c) {
        int longest = 1;
        for (int[] mv : MOVES) {
            int nr = r + mv[0], nc = c + mv[1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && m[nr][nc] > m[r][c]) longest = Math.max(longest, 1 + walk(nr, nc));
        }
        return longest;
    }
    public int solve(int[][] matrix) {
        m = matrix; rows = matrix.length; cols = matrix[0].length;
        int best = 0;
        for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) best = Math.max(best, walk(i, j));
        return best;
    }
}
