import java.util.*;

class Solution {
    private int[] a;
    private boolean[] used;
    private List<Integer> out;
    private long span;

    public int[] solve(int[] nums) {
        int lo = Integer.MAX_VALUE, hi = Integer.MIN_VALUE;
        for (int x : nums) {
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
        }
        span = (long) hi - lo;
        a = nums.clone();
        Arrays.sort(a);
        used = new boolean[a.length];
        out = new ArrayList<>();
        if (!place(0, 0, 0)) return new int[0];
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }

    private boolean place(long sum, long low, long high) {
        if (high - low >= span) return false;
        for (int k = 0; k < a.length; k++) {
            if (used[k] || (k > 0 && a[k] == a[k - 1] && !used[k - 1])) continue;
            used[k] = true;
            out.add(a[k]);
            long s = sum + a[k];
            if (place(s, Math.min(low, s), Math.max(high, s))) return true;
            out.remove(out.size() - 1);
            used[k] = false;
        }
        return out.size() == a.length;
    }
}
