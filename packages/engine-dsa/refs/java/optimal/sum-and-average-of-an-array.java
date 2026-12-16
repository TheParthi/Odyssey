import java.util.*;

class Solution {
    public Result solve(int[] nums) {
        int sum = 0;
        for (int x : nums) sum += x;
        return new Result(sum, (double) sum / nums.length);
    }
}
