import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        List<Integer> diffs = new ArrayList<>();
        for (int i = 0; i < nums.length; i++)
            for (int j = i + 1; j < nums.length; j++)
                if (nums[i] > nums[j]) diffs.add(nums[i] - nums[j]);
        if (diffs.size() < k) return -1;
        Collections.sort(diffs);
        return diffs.get(k - 1);
    }
}
