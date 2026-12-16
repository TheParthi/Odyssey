import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        long sum = 0;
        int left = 0, best = -1;
        for (int right = 0; right < nums.length; right++) {
            int x = nums[right];
            int c = count.merge(x, 1, Integer::sum);
            if (c == 1) sum += x;
            while (sum >= k) {
                if (best == -1 || right - left + 1 < best) best = right - left + 1;
                int y = nums[left];
                int cy = count.get(y) - 1;
                if (cy == 0) { count.remove(y); sum -= y; } else count.put(y, cy);
                left++;
            }
        }
        return best;
    }
}
