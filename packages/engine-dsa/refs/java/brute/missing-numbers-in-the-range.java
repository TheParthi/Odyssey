import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        List<Integer> missing = new ArrayList<>();
        for (int v = 1; v <= n; v++) {
            boolean found = false;
            for (int k = 0; k < n; k++) {
                if (nums[k] == v) { found = true; break; }
            }
            if (!found) missing.add(v);
        }
        int[] res = new int[missing.size()];
        for (int i = 0; i < res.length; i++) res[i] = missing.get(i);
        return res;
    }
}
