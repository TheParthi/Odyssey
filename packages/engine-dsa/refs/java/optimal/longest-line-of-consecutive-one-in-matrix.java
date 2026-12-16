import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        int m = mat.length, n = mat[0].length;
        int[][] hor = new int[m][n], ver = new int[m][n], dia = new int[m][n], anti = new int[m][n];
        int best = 0;
        for (int r = 0; r < m; r++) {
            for (int c = 0; c < n; c++) {
                if (mat[r][c] == 1) {
                    hor[r][c] = c > 0 ? hor[r][c - 1] + 1 : 1;
                    ver[r][c] = r > 0 ? ver[r - 1][c] + 1 : 1;
                    dia[r][c] = r > 0 && c > 0 ? dia[r - 1][c - 1] + 1 : 1;
                    anti[r][c] = r > 0 && c + 1 < n ? anti[r - 1][c + 1] + 1 : 1;
                    best = Math.max(best, Math.max(Math.max(hor[r][c], ver[r][c]), Math.max(dia[r][c], anti[r][c])));
                }
            }
        }
        return best;
    }
}
