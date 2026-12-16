import java.util.*;

class Solution {
    public int[] solve(int[] nums, int a, int b, int c) {
        int[] out = new int[nums.length];
        for (int i = 0; i < nums.length; i++) out[i] = a * nums[i] * nums[i] + b * nums[i] + c;
        Arrays.sort(out);
        return out;
    }
}
