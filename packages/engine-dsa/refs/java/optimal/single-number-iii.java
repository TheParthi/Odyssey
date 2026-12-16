import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int xor = 0;
        for (int v : nums) xor ^= v;
        int low = xor & -xor;
        int a = 0, b = 0;
        for (int v : nums) {
            if ((v & low) != 0) a ^= v;
            else b ^= v;
        }
        return a < b ? new int[]{a, b} : new int[]{b, a};
    }
}