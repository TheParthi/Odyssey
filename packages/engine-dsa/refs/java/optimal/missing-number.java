import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long n = nums.length;
        long missing = n * (n + 1) / 2;
        for (int x : nums) missing -= x;
        return (int) missing;
    }
}
