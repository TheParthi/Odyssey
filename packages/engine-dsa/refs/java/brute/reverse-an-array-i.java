import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] out = new int[nums.length];
        int p = 0;
        for (int i = nums.length - 1; i >= 0; i--) out[p++] = nums[i];
        return out;
    }
}
