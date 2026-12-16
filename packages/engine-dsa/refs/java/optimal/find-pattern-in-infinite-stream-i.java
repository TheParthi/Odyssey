import java.util.*;

class Solution {
    public int solve(int[] bits, int[] pattern) {
        int m = pattern.length;
        long full = (1L << m) - 1;
        long want = 0;
        for (int k = 0; k < m; k++) want = want * 2 + pattern[k];
        long recent = 0;
        int index = 0, pos = 0;
        while (true) {
            int bit = bits[pos % bits.length];
            pos++;
            recent = (recent * 2 + bit) & full;
            index++;
            if (index >= m && recent == want) return index - m;
        }
    }
}
