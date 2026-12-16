import java.util.*;

class BruteGrid {
    private final int[][] cells;
    BruteGrid(int[][] matrix) {
        cells = new int[matrix.length][];
        for (int r = 0; r < matrix.length; r++) cells[r] = matrix[r].clone();
    }
    void update(int row, int col, int val) { cells[row][col] = val; }
    int sumRegion(int row1, int col1, int row2, int col2) {
        int total = 0;
        for (int r = row1; r <= row2; r++)
            for (int c = col1; c <= col2; c++) total += cells[r][c];
        return total;
    }
}

class Solution {
    public Integer[] solve(int[][] matrix, Op[] ops) {
        BruteGrid grid = new BruteGrid(matrix);
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op o = ops[i];
            if (o.op.equals("update")) { grid.update(o.a1, o.a2, o.a3); out[i] = null; }
            else out[i] = grid.sumRegion(o.a1, o.a2, o.a3, o.a4);
        }
        return out;
    }
}
