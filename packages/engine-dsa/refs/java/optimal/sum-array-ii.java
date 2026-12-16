import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int sum = 0;
        for (int x : nums) sum += x;
        return sum;
    }
}
