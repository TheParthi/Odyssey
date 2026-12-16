import java.util.*;

class Solution {
    public int[][] solve(int[] queries) {
        int[][] out = new int[queries.length][];
        for (int i = 0; i < queries.length; i++) {
            int n = queries[i];
            int calls = n <= 1 ? 1 : 2 * n - 1;
            int depth = 1, len = n;
            while (len > 1) { len = len - len / 2; depth++; }
            out[i] = new int[] { calls, depth };
        }
        return out;
    }
}
