import java.util.*;

class Solution {
    public boolean[] solve(Op[] ops) {
        Map<String, Integer> next = new HashMap<>();
        boolean[] out = new boolean[ops.length];
        for (int i = 0; i < ops.length; i++) {
            int t = ops[i].a0;
            String msg = ops[i].a1;
            if (t < next.getOrDefault(msg, 0)) out[i] = false;
            else { next.put(msg, t + 10); out[i] = true; }
        }
        return out;
    }
}
