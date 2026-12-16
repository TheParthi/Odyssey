import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        int[] boss = new int[n + 1];
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("join")) {
                boss[o.a1] = o.a2;
            } else {
                int c = o.a1, steps = 0;
                while (boss[c] != 0) {
                    c = boss[c];
                    steps++;
                }
                out.add(steps);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
