import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        List<Integer> taken = new ArrayList<>();
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("leave")) {
                taken.remove(Integer.valueOf(o.a1));
                continue;
            }
            if (taken.isEmpty()) { taken.add(0); out.add(0); continue; }
            int best = 0, bestDist = taken.get(0), at = 0;
            for (int i = 1; i < taken.size(); i++) {
                int gap = (taken.get(i) - taken.get(i - 1)) / 2;
                if (gap > bestDist) { best = taken.get(i - 1) + gap; bestDist = gap; at = i; }
            }
            int last = taken.get(taken.size() - 1);
            if (n - 1 - last > bestDist) { best = n - 1; at = taken.size(); }
            taken.add(at, best);
            out.add(best);
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
