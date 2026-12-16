import java.util.*;

class NumMatrix {
    int m, n;
    int[][] vals, tree;
    NumMatrix(int[][] matrix) {
        m = matrix.length;
        n = matrix[0].length;
        vals = new int[m][n];
        tree = new int[m + 1][n + 1];
        for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) update(r, c, matrix[r][c]);
    }
    void update(int row, int col, int val) {
        int delta = val - vals[row][col];
        vals[row][col] = val;
        for (int i = row + 1; i <= m; i += i & -i) for (int j = col + 1; j <= n; j += j & -j) tree[i][j] += delta;
    }
    int prefix(int rows, int cols) {
        int t = 0;
        for (int i = rows; i > 0; i -= i & -i) for (int j = cols; j > 0; j -= j & -j) t += tree[i][j];
        return t;
    }
    int sumRegion(int r1, int c1, int r2, int c2) {
        return prefix(r2 + 1, c2 + 1) - prefix(r1, c2 + 1) - prefix(r2 + 1, c1) + prefix(r1, c1);
    }
}

class Solution {
    public Integer[] solve(int[][] matrix, Op[] ops) {
        NumMatrix g = new NumMatrix(matrix);
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op o = ops[i];
            if (o.op.equals("update")) { g.update(o.a1, o.a2, o.a3); out[i] = null; }
            else out[i] = g.sumRegion(o.a1, o.a2, o.a3, o.a4);
        }
        return out;
    }
}
