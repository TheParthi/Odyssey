import java.util.*;

class Solution {
    public int[] solve(int[] nums, int x) {
        int floor = -1, ceil = -1;
        for (int v : nums) {
            if (v <= x) floor = v;
            if (v >= x && ceil == -1) ceil = v;
        }
        return new int[] { floor, ceil };
    }
}
