import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        for (int x : mat[0]) {
            boolean inAll = true;
            for (int r = 1; r < mat.length; r++) {
                boolean found = false;
                for (int v : mat[r]) {
                    if (v == x) {
                        found = true;
                        break;
                    }
                }
                if (!found) {
                    inAll = false;
                    break;
                }
            }
            if (inAll) {
                return x;
            }
        }
        return -1;
    }
}
