import java.util.*;

class Solution {
    static int atMost(int[] nums, int g) {
        Map<Integer, Integer> count = new HashMap<>();
        int left = 0, total = 0;
        for (int right = 0; right < nums.length; right++) {
            count.merge(nums[right], 1, Integer::sum);
            while (count.size() > g) {
                if (count.merge(nums[left], -1, Integer::sum) == 0) count.remove(nums[left]);
                left++;
            }
            total += right - left + 1;
        }
        return total;
    }

    public int solve(int[] nums, int k) {
        return atMost(nums, k) - atMost(nums, k - 1);
    }
}