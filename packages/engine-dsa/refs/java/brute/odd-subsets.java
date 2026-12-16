import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int n = nums.length;
        List<int[]> result = new ArrayList<>();
        for (int mask = 1; mask < (1 << n); mask++) {
            int sum = 0;
            List<Integer> pick = new ArrayList<>();
            for (int i = 0; i < n; i++) if (((mask >> i) & 1) == 1) { sum += nums[i]; pick.add(nums[i]); }
            if ((sum & 1) == 1) result.add(pick.stream().mapToInt(Integer::intValue).toArray());
        }
        return result.toArray(new int[0][]);
    }
}
