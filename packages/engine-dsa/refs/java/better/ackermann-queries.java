import java.util.*;

class Solution {
    private final Map<Long, Integer> memo = new HashMap<>();

    private int ack(int m, int n) {
        long key = ((long) m << 32) | (n & 0xffffffffL);
        Integer hit = memo.get(key);
        if (hit != null) return hit;
        int value = n + 1;
        if (m > 0 && n == 0) value = ack(m - 1, 1);
        else if (m > 0) value = ack(m - 1, ack(m, n - 1));
        memo.put(key, value);
        return value;
    }

    public int[] solve(int[][] queries) {
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = ack(queries[i][0], queries[i][1]);
        return out;
    }
}
