import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int n = nums.length;
        boolean[] done = new boolean[n];
        List<int[]> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if (done[i]) continue;
            int count = 0;
            for (int j = i; j < n; j++)
                if (nums[j] == nums[i]) { done[j] = true; count++; }
            out.add(new int[] { nums[i], count });
        }
        return out.toArray(new int[0][]);
    }
}
