import java.util.*;

class Solution {
    public int solve(int n) {
        String bin = Long.toString(n, 2);
        for (int k = bin.length() - 1; k >= 0; k--)
            if (bin.charAt(k) == '0') return (int) (n + (1L << (bin.length() - 1 - k)));
        return (int) (n + (1L << bin.length()));
    }
}
