import java.util.*;

class Solution {
    public int solve(int r, int c) {
        int n = r - 1;
        int k = Math.min(c - 1, r - c);
        long res = 1;
        for (int i = 0; i < k; i++) res = res * (n - i) / (i + 1);
        return (int) res;
    }
}
