import java.util.*;

class RowPrefixGrid {
    private final int[][] cells;
    private final int[][] pre;

    RowPrefixGrid(int[][] matrix) {
        cells = new int[matrix.length][];
        pre = new int[matrix.length][];
        for (int r = 0; r < matrix.length; r++) {
            cells[r] = matrix[r].clone();
            pre[r] = new int[matrix[r].length + 1];
            rebuild(r, 0);
        }
    }

    private void rebuild(int r, int from) {
        for (int c = from; c < cells[r].length; c++) pre[r][c + 1] = pre[r][c] + cells[r][c];
    }

    void update(int row, int col, int val) {
        cells[row][col] = val;
        rebuild(row, col);
    }

    int sumRegion(int row1, int col1, int row2, int col2) {
        int total = 0;
        for (int r = row1; r <= row2; r++) total += pre[r][col2 + 1] - pre[r][col1];
        return total;
    }
}

class Solution {
    public Integer[] solve(int[][] matrix, Op[] ops) {
        RowPrefixGrid grid = new RowPrefixGrid(matrix);
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op o = ops[i];
            if (o.op.equals("update")) { grid.update(o.a1, o.a2, o.a3); out[i] = null; }
            else out[i] = grid.sumRegion(o.a1, o.a2, o.a3, o.a4);
        }
        return out;
    }
}
