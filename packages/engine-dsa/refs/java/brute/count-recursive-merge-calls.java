import java.util.*;

class Solution {
    private int calls;
    private int deepest;

    private void split(int len, int depth) {
        calls++;
        deepest = Math.max(deepest, depth);
        if (len <= 1) return;
        split(len / 2, depth + 1);
        split(len - len / 2, depth + 1);
    }

    public int[][] solve(int[] queries) {
        int[][] out = new int[queries.length][];
        for (int i = 0; i < queries.length; i++) {
            calls = 0;
            deepest = 0;
            split(queries[i], 1);
            out[i] = new int[]{calls, deepest};
        }
        return out;
    }
}
