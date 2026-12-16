import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Integer[] out = new Integer[nums.length];
        for (int i = 0; i < nums.length; i++) out[i] = nums[i];
        Arrays.sort(out, (x, y) -> Math.abs(x) != Math.abs(y) ? Integer.compare(Math.abs(x), Math.abs(y)) : Integer.compare(x, y));
        int[] r = new int[nums.length];
        for (int i = 0; i < nums.length; i++) r[i] = out[i];
        return r;
    }
}
