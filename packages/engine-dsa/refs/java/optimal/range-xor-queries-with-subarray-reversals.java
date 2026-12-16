import java.util.*;

class Solution {
    private int[] val, pri, lc, rc, size, agg, flip;

    public int[] solve(int[] nums, int[][] queries) {
        int n = nums.length;
        val = new int[n + 1]; pri = new int[n + 1]; lc = new int[n + 1]; rc = new int[n + 1];
        size = new int[n + 1]; agg = new int[n + 1]; flip = new int[n + 1];
        pri[0] = -1;
        for (int t = 1; t <= n; t++) { val[t] = nums[t - 1]; agg[t] = val[t]; size[t] = 1; pri[t] = (t * 37 + 11) % 101; }
        int root = 0;
        for (int i = 1; i <= n; i++) root = merge(root, i);
        List<Integer> out = new ArrayList<>();
        for (int[] q : queries) {
            int type = q[0], x = q[1], y = q[2];
            int last = type == 1 ? x : y;
            int[] parts = split(root, x);
            int[] rest = split(parts[1], last - x + 1);
            int mid = rest[0];
            if (type == 1) { val[mid] = y; pull(mid); }
            else if (type == 2) out.add(agg[mid]);
            else flip[mid] ^= 1;
            root = merge(parts[0], merge(mid, rest[1]));
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }

    private void pull(int t) {
        size[t] = size[lc[t]] + size[rc[t]] + 1;
        agg[t] = agg[lc[t]] ^ val[t] ^ agg[rc[t]];
    }

    private void push(int t) {
        if (flip[t] == 1) {
            int keep = lc[t]; lc[t] = rc[t]; rc[t] = keep;
            flip[lc[t]] ^= 1; flip[rc[t]] ^= 1; flip[t] = 0;
        }
    }

    private int[] split(int t, int k) {
        if (t == 0) return new int[] { 0, 0 };
        push(t);
        if (size[lc[t]] >= k) {
            int[] p = split(lc[t], k);
            lc[t] = p[1]; pull(t);
            return new int[] { p[0], t };
        }
        int[] p = split(rc[t], k - size[lc[t]] - 1);
        rc[t] = p[0]; pull(t);
        return new int[] { t, p[1] };
    }

    private int merge(int a, int b) {
        if (a == 0 || b == 0) return a + b;
        if (pri[a] > pri[b]) { push(a); rc[a] = merge(rc[a], b); pull(a); return a; }
        push(b); lc[b] = merge(a, lc[b]); pull(b); return b;
    }
}
