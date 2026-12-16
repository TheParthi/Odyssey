import java.util.*;

class Solution {
    public int solve(int[] nums, int[] goodNumbers) {
        Set<Integer> good = new HashSet<>();
        for (int g : goodNumbers) good.add(g);
        int run = 0, best = 0;
        for (int x : nums) {
            if (good.contains(x)) best = Math.max(best, ++run);
            else run = 0;
        }
        return best;
    }
}
