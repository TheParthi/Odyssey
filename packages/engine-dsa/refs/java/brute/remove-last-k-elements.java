import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int keep = nums.length - k;
        int[] out = new int[keep];
        for (int i = 0; i < keep; i++) out[i] = nums[i];
        return out;
    }
}
