import java.util.*;

class Solution {
    private List<List<int[]>> compress(int[][] mat) {
        List<List<int[]>> out = new ArrayList<>();
        for (int[] row : mat) {
            List<int[]> list = new ArrayList<>();
            for (int c = 0; c < row.length; c++) if (row[c] != 0) list.add(new int[] { c, row[c] });
            out.add(list);
        }
        return out;
    }

    public int[][] solve(int[][] mat1, int[][] mat2) {
        int m = mat1.length, n = mat2[0].length;
        List<List<int[]>> rows1 = compress(mat1), rows2 = compress(mat2);
        int[][] ans = new int[m][n];
        for (int i = 0; i < m; i++) {
            for (int[] pa : rows1.get(i)) {
                for (int[] jb : rows2.get(pa[0])) ans[i][jb[0]] += pa[1] * jb[1];
            }
        }
        return ans;
    }
}
