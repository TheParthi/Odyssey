import java.util.*;

class Solution {
    static int upTo(int n) {
        int m = n % 4;
        if (m == 0) return n;
        if (m == 1) return 1;
        if (m == 2) return n + 1;
        return 0;
    }

    public int solve(int l, int r) {
        return upTo(l - 1) ^ upTo(r);
    }
}