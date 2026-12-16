import java.util.*;

class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        int[] a = nums.clone();
        List<Integer> out = new ArrayList<>();
        for (int[] q : queries) {
            int type = q[0], x = q[1], y = q[2];
            if (type == 1) {
                a[x] = y;
            } else if (type == 2) {
                int acc = 0;
                for (int i = x; i <= y; i++) acc ^= a[i];
                out.add(acc);
            } else {
                int lo = x, hi = y;
                while (lo < hi) {
                    int tmp = a[lo];
                    a[lo] = a[hi];
                    a[hi] = tmp;
                    lo++;
                    hi--;
                }
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
