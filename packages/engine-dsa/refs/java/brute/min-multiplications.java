import java.util.*;

class Solution {
    public int solve(int[] arr, int start, int end, int mod) {
        final int INF = Integer.MAX_VALUE;
        int[] steps = new int[mod];
        Arrays.fill(steps, INF);
        steps[start] = 0;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int v = 0; v < mod; v++) {
                if (steps[v] == INF) continue;
                for (int a : arr) {
                    int to = (int) (((long) v * a) % mod);
                    if (steps[v] + 1 < steps[to]) {
                        steps[to] = steps[v] + 1;
                        changed = true;
                    }
                }
            }
        }
        return steps[end] == INF ? -1 : steps[end];
    }
}
