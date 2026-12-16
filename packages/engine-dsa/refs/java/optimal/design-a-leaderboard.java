import java.util.*;

class Solution {
    public Integer[] solve(Op[] ops) {
        Map<Integer, Integer> score = new HashMap<>();
        TreeMap<Integer, Integer> sorted = new TreeMap<>();
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op o = ops[i];
            if (o.op.equals("add")) {
                int old = score.getOrDefault(o.a1, 0);
                if (old > 0) remove(sorted, old);
                score.put(o.a1, old + o.a2);
                sorted.merge(old + o.a2, 1, Integer::sum);
                out[i] = null;
            } else if (o.op.equals("top")) {
                int left = o.a1, sum = 0;
                for (Map.Entry<Integer, Integer> e : sorted.descendingMap().entrySet()) {
                    int take = Math.min(left, e.getValue());
                    sum += take * e.getKey();
                    left -= take;
                    if (left == 0) break;
                }
                out[i] = sum;
            } else {
                Integer old = score.remove(o.a1);
                if (old != null) remove(sorted, old);
                out[i] = null;
            }
        }
        return out;
    }

    private static void remove(TreeMap<Integer, Integer> m, int v) {
        Integer c = m.get(v);
        if (c == null) return;
        if (c == 1) m.remove(v); else m.put(v, c - 1);
    }
}
