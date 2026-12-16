import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        long diff = 0, sqDiff = 0;
        for (int i = 0; i < nums.length; i++) {
            diff += nums[i] - (i + 1);
            sqDiff += (long) nums[i] * nums[i] - (long) (i + 1) * (i + 1);
        }
        long sum = sqDiff / diff;
        long repeating = (diff + sum) / 2;
        long missing = repeating - diff;
        return new int[]{(int) repeating, (int) missing};
    }
}
