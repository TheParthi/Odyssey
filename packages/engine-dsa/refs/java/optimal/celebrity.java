import java.util.*;

class Solution {
    public int solve(int[][] M) {
        int n = M.length, top = 0, down = n - 1;
        while (top < down) {
            if (M[top][down] == 1) top++;
            else down--;
        }
        int c = top;
        for (int p = 0; p < n; p++) {
            if (p == c) continue;
            if (M[c][p] == 1 || M[p][c] == 0) return -1;
        }
        return c;
    }
}
