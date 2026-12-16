import java.util.*;

class Solution {
    public int solve(int[] a, int[] b, int[] c) {
        int count = 0;
        for (int x : a) for (int y : b) for (int z : c) {
            String bits = Integer.toBinaryString(x ^ y ^ z).replace("0", "");
            if (bits.length() % 2 == 0) count++;
        }
        return count;
    }
}
