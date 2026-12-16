import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        boolean[] seen = new boolean[n + 1];
        for (int x : nums) if (x >= 0 && x <= n) seen[x] = true;
        List<Integer> missing = new ArrayList<>();
        for (int v = 1; v <= n; v++) if (!seen[v]) missing.add(v);
        int[] res = new int[missing.size()];
        for (int i = 0; i < res.length; i++) res[i] = missing.get(i);
        return res;
    }
}
