import java.util.*;

class Solution {
    public double solve(int[] nums) {
        double sum = 0;
        for (int x : nums) sum += x;
        return sum / nums.length;
    }
}
