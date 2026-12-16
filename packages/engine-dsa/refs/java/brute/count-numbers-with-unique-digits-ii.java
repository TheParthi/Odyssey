import java.util.*;

class Solution {
    public int solve(int a, int b) {
        int count = 0;
        for (long x = a; x <= b; x++) {
            boolean[] seen = new boolean[10];
            boolean ok = true;
            long rest = x;
            while (rest > 0 && ok) {
                int digit = (int) (rest % 10);
                if (seen[digit]) ok = false;
                seen[digit] = true;
                rest /= 10;
            }
            if (ok) count++;
        }
        return count;
    }
}
