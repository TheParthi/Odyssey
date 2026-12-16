import java.util.*;

class Solution {
    public Result solve(int[] nums) {
        int sum = 0;
        for (int i = 0; i < nums.length; i++) sum += nums[i];
        int again = 0;
        for (int j = 0; j < nums.length; j++) again += nums[j];
        double average = (double) again / nums.length;
        return new Result(sum, average);
    }
}
