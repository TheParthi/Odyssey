import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        int rep = 0, left = 0, best = 0;
        for (int right = 0; right < nums.length; right++) {
            if (count.merge(nums[right], 1, Integer::sum) == 2) rep++;
            while (rep > k) {
                if (count.merge(nums[left], -1, Integer::sum) == 1) rep--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
