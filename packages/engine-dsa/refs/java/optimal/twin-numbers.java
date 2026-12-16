import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int ans = 0;
        for (int b = 0; b < 14; b++) {
            int ones = 0;
            for (int x : nums) ones += (x >> b) & 1;
            if (ones % 3 == 2) ans |= 1 << b;
        }
        return ans;
    }
}
