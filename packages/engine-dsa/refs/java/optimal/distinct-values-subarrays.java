import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> last = new HashMap<>();
        int left = 0;
        long count = 0;
        for (int right = 0; right < nums.length; right++) {
            Integer p = last.get(nums[right]);
            if (p != null && p >= left) left = p + 1;
            last.put(nums[right], right);
            count += right - left + 1;
        }
        return (int) count;
    }
}
