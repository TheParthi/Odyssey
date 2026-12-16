import java.util.*;

class Solution {
    public double solve(int[] nums) {
        int n = nums.length;
        double avg = 0;
        for (int i = 0; i < n; i++) avg += (double) nums[i] / n;
        return avg;
    }
}
