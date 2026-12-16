import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        int[] team = new int[n + 1];
        long[] xp = new long[n + 1];
        for (int p = 0; p <= n; p++) team[p] = p;
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("join")) {
                int from = team[o.a1];
                int to = team[o.a2];
                for (int p = 1; p <= n; p++) {
                    if (team[p] == from) team[p] = to;
                }
            } else if (o.op.equals("add")) {
                int label = team[o.a1];
                for (int p = 1; p <= n; p++) {
                    if (team[p] == label) xp[p] += o.a2;
                }
            } else {
                out.add((int) xp[o.a1]);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
