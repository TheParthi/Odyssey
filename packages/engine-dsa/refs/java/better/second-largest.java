import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int largest = -1;
        for (int x : nums) if (x > largest) largest = x;
        int second = -1;
        for (int x : nums) if (x != largest && x > second) second = x;
        return second;
    }
}
