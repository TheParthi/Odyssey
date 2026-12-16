import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int first = -1, second = -1;
        for (int x : nums) {
            if (x > first) { second = first; first = x; }
            else if (x < first && x > second) second = x;
        }
        return second;
    }
}
