import java.util.*;

class Solution {
    public boolean solve(int[] nums, int target) {
        for (int x : nums) if (x == target) return true;
        return false;
    }
}
