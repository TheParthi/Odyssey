import java.util.*;

class Solution {
    public int[] solve(int[] price, int[][] queries) {
        int n = price.length;
        int[] p = Arrays.copyOf(price, n);
        List<Integer> out = new ArrayList<>();
        for (int[] q : queries) {
            if (q[0] == 1) {
                p[q[1] - 1] = q[2];
            } else {
                int best = Integer.MAX_VALUE;
                for (int a = 1; a <= n; a++) {
                    best = Math.min(best, p[a - 1] + Math.abs(a - q[1]));
                }
                out.add(best);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
