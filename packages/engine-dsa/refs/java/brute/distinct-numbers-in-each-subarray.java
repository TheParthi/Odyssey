import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        List<Integer> ans = new ArrayList<>();
        for (int i = 0; i + k <= nums.length; i++) {
            Set<Integer> seen = new HashSet<>();
            for (int j = i; j < i + k; j++) seen.add(nums[j]);
            ans.add(seen.size());
        }
        int[] out = new int[ans.size()];
        for (int i = 0; i < out.length; i++) out[i] = ans.get(i);
        return out;
    }
}
