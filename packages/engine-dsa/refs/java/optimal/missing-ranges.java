import java.util.*;

class Solution {
    public int[][] solve(int[] nums, int lower, int upper) {
        List<int[]> out = new ArrayList<>();
        long prev = (long) lower - 1;
        for (int i = 0; i <= nums.length; i++) {
            long cur = i < nums.length ? nums[i] : (long) upper + 1;
            if (cur - prev >= 2) out.add(new int[] { (int) (prev + 1), (int) (cur - 1) });
            prev = cur;
        }
        return out.toArray(new int[0][]);
    }
}
