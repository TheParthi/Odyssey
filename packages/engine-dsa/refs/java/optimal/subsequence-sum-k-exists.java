import java.util.*;

class Solution {
    public boolean solve(int[] nums, int k) {
        boolean[] can = new boolean[k + 1];
        can[0] = true;
        for (int x : nums)
            for (int s = k; s >= x; s--)
                if (can[s - x]) can[s] = true;
        return can[k];
    }
}
