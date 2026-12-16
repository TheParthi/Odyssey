import java.util.*;

class Solution {
    public int solve(int[] nums, int d) {
        Map<Integer, Integer> cnt = new HashMap<>();
        int count = 0;
        for (int j = 0; j < nums.length; j++) {
            for (int k = j + 1; k < nums.length; k++) {
                int need = (d - (nums[j] + nums[k]) % d) % d;
                count += cnt.getOrDefault(need, 0);
            }
            cnt.merge(nums[j] % d, 1, Integer::sum);
        }
        return count;
    }
}
