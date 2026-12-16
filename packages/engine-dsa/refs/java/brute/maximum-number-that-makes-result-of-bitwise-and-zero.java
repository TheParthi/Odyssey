import java.util.*;

class Solution {
    public int solve(int n) {
        int x = n + 1;
        int acc = -1;
        while (acc != 0) {
            x = x - 1;
            acc = x;
            for (int j = x + 1; j <= n; j++) acc &= j;
        }
        return x;
    }
}
