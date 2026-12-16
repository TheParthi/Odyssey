import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        List<Integer> ans = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {
            count.merge(nums[i], 1, Integer::sum);
            if (i >= k) {
                int out = nums[i - k];
                if (count.merge(out, -1, Integer::sum) == 0) count.remove(out);
            }
            if (i >= k - 1) ans.add(count.size());
        }
        int[] res = new int[ans.size()];
        for (int i = 0; i < res.length; i++) res[i] = ans.get(i);
        return res;
    }
}
