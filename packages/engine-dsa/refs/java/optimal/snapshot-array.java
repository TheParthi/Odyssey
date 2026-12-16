import java.util.*;

class Solution {
    public int[] solve(int length, Op[] ops) {
        List<List<int[]>> hist = new ArrayList<>();
        for (int i = 0; i < length; i++) hist.add(new ArrayList<>());
        int snapId = 0;
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("set")) {
                List<int[]> h = hist.get(o.a1);
                if (!h.isEmpty() && h.get(h.size() - 1)[0] == snapId) h.get(h.size() - 1)[1] = o.a2;
                else h.add(new int[] { snapId, o.a2 });
            } else if (o.op.equals("snap")) {
                out.add(snapId++);
            } else {
                List<int[]> h = hist.get(o.a1);
                int lo = 0, hi = h.size() - 1, ans = 0;
                while (lo <= hi) {
                    int mid = (lo + hi) >> 1;
                    if (h.get(mid)[0] <= o.a2) { ans = h.get(mid)[1]; lo = mid + 1; } else hi = mid - 1;
                }
                out.add(ans);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
