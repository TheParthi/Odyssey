import java.util.*;

class Solution {
    public int solve(int[] a, int[] b, int[] c) {
        int count = 0;
        for (int x : a) for (int y : b) for (int z : c) {
            int t = x ^ y ^ z, bits = 0;
            while (t > 0) { t &= t - 1; bits++; }
            if (bits % 2 == 0) count++;
        }
        return count;
    }
}
