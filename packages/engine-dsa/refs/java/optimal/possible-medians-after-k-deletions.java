import java.util.*;

class Solution {
    public int[] solve(int[] nums, int K) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int m = (a.length - K + 1) / 2;
        List<Integer> out = new ArrayList<>();
        for (int p = m - 1; p <= m - 1 + K; p++) {
            if (out.isEmpty() || out.get(out.size() - 1) != a[p]) out.add(a[p]);
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
