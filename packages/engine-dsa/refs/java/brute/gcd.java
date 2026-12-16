import java.util.*;

class Solution {
    public int solve(int n1, int n2) {
        for (int d = Math.min(n1, n2); d >= 1; d--)
            if (n1 % d == 0 && n2 % d == 0) return d;
        return 0;
    }
}
