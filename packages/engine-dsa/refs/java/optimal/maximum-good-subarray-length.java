import java.util.*;

class Solution {
    public int solve(int[] nums, int[] badNumbers) {
        Set<Integer> bad = new HashSet<>();
        for (int b : badNumbers) bad.add(b);
        Map<Integer, Integer> count = new HashMap<>();
        int left = 0, best = 0;
        for (int right = 0; right < nums.length; right++) {
            if (bad.contains(nums[right])) count.merge(nums[right], 1, Integer::sum);
            while (count.size() == bad.size()) {
                int y = nums[left];
                if (bad.contains(y) && count.merge(y, -1, Integer::sum) == 0) count.remove(y);
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
