import java.util.*;

class Solution {
    public int solve(int n) {
        int[] turn = {0, 1, -1, -1, -1, -1, 9, -1, 8, 6};
        int count = 0;
        for (long x = 1; x <= n; x++) {
            long rest = x, rotated = 0;
            while (rest > 0) {
                int d = (int) (rest % 10);
                if (turn[d] < 0) break;
                rotated = rotated * 10 + turn[d];
                rest /= 10;
            }
            if (rest == 0 && rotated != x) count++;
        }
        return count;
    }
}
