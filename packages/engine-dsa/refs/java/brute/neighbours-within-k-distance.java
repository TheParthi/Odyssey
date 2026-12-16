import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int[] out = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            int count = 0;
            for (int j = 0; j < nums.length; j++) {
                if (Math.abs((long) nums[j] - nums[i]) <= k) {
                    count++;
                }
            }
            out[i] = count;
        }
        return out;
    }
}
