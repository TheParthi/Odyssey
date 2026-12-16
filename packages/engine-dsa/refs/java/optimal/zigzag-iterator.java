import java.util.*;

class Solution {
    public long[] solve(long[] v1, int[] v2) {
        long[] out = new long[v1.length + v2.length];
        ArrayDeque<int[]> q = new ArrayDeque<>();
        if (v1.length > 0) q.add(new int[] { 0, 0 });
        if (v2.length > 0) q.add(new int[] { 1, 0 });
        int k = 0;
        while (!q.isEmpty()) {
            int[] e = q.poll();
            int len = e[0] == 0 ? v1.length : v2.length;
            if (e[1] + 1 < len) q.add(new int[] { e[0], e[1] + 1 });
            out[k++] = e[0] == 0 ? v1[e[1]] : v2[e[1]];
        }
        return out;
    }
}
