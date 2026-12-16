import java.util.*;

class Solution {
    private int[] nums;
    private int k;
    private List<Integer> chosen = new ArrayList<>();

    public int solve(int[] nums, int k) {
        this.nums = nums;
        this.k = k;
        return (int) count(0);
    }

    private long count(int i) {
        if (i == nums.length) return 1;
        long ways = count(i + 1);
        if (!chosen.contains(nums[i] - k) && !chosen.contains(nums[i] + k)) {
            chosen.add(nums[i]);
            ways += count(i + 1);
            chosen.remove(chosen.size() - 1);
        }
        return ways;
    }
}
