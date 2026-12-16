import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int x = 0;
        for (int v : nums) x ^= v;
        return x;
    }
}
