import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int ones = 0, twos = 0;
        for (int v : nums) {
            ones = (ones ^ v) & ~twos;
            twos = (twos ^ v) & ~ones;
        }
        return ones;
    }
}