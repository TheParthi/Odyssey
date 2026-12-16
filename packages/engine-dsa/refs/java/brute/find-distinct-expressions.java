import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        List<Integer> found = new ArrayList<>();
        for (int mask = 0; mask < (1 << (n - 1)); mask++) {
            int total = nums[0];
            for (int i = 1; i < n; i++) {
                if (((mask >> (i - 1)) & 1) == 1) {
                    total -= nums[i];
                } else {
                    total += nums[i];
                }
            }
            if (!found.contains(total)) {
                found.add(total);
            }
        }
        Collections.sort(found);
        int[] res = new int[found.size()];
        for (int i = 0; i < res.length; i++) {
            res[i] = found.get(i);
        }
        return res;
    }
}
