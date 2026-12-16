import java.util.*;

class Solution {
    public boolean[] solve(Op[] ops) {
        List<int[]> parts = new ArrayList<>();
        List<Boolean> out = new ArrayList<>();
        for (Op o : ops) {
            int left = o.a1, right = o.a2;
            if (o.op.equals("add")) {
                List<int[]> before = new ArrayList<>(), after = new ArrayList<>();
                int s = left, e = right;
                for (int[] p : parts) {
                    if (p[1] < s) before.add(p);
                    else if (p[0] > e) after.add(p);
                    else { s = Math.min(s, p[0]); e = Math.max(e, p[1]); }
                }
                before.add(new int[] { s, e });
                before.addAll(after);
                parts = before;
            } else if (o.op.equals("remove")) {
                List<int[]> next = new ArrayList<>();
                for (int[] p : parts) {
                    if (p[1] <= left || p[0] >= right) next.add(p);
                    else {
                        if (p[0] < left) next.add(new int[] { p[0], left });
                        if (p[1] > right) next.add(new int[] { right, p[1] });
                    }
                }
                parts = next;
            } else {
                int lo = 0, hi = parts.size() - 1, hit = -1;
                while (lo <= hi) {
                    int mid = (lo + hi) >> 1;
                    if (parts.get(mid)[0] <= left) { hit = mid; lo = mid + 1; } else hi = mid - 1;
                }
                out.add(hit >= 0 && parts.get(hit)[1] >= right);
            }
        }
        boolean[] r = new boolean[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
