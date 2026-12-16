import java.util.*;

class Solution {
    long perm(int n, int r) {
        long p = 1;
        for (int t = 0; t < r; t++) p *= n - t;
        return p;
    }

    long upTo(int x) {
        String s = Integer.toString(x);
        int len = s.length();
        long total = 0;
        for (int k = 1; k < len; k++) total += 9 * perm(9, k - 1);
        boolean[] used = new boolean[10];
        for (int i = 0; i < len; i++) {
            int top = s.charAt(i) - '0';
            for (int d = i == 0 ? 1 : 0; d < top; d++) if (!used[d]) total += perm(9 - i, len - i - 1);
            if (used[top]) return total;
            used[top] = true;
        }
        return total + 1;
    }

    public int solve(int a, int b) {
        return (int) (upTo(b) - (a > 1 ? upTo(a - 1) : 0));
    }
}
