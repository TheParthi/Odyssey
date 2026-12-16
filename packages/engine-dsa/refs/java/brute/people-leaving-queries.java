import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        boolean[] gone = new boolean[n + 1];
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("leave")) {
                gone[o.a1] = true;
            } else {
                int found = -1;
                for (int y = o.a1; y <= n; y++) {
                    if (!gone[y]) {
                        found = y;
                        break;
                    }
                }
                out.add(found);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
