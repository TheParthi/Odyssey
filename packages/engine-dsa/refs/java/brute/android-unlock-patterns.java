import java.util.*;

class Solution {
    boolean[] used = new boolean[10];
    int count = 0, m, n;
    int crossed(int a, int b) {
        if (((a - 1) % 3 + (b - 1) % 3) % 2 == 0 && ((a - 1) / 3 + (b - 1) / 3) % 2 == 0) return (a + b) / 2;
        return 0;
    }
    void walk(int cur, int len) {
        if (len >= m) count++;
        if (len == n) return;
        used[cur] = true;
        for (int next = 1; next <= 9; next++) {
            int c = crossed(cur, next);
            if (!used[next] && (c == 0 || used[c])) walk(next, len + 1);
        }
        used[cur] = false;
    }
    public int solve(int m, int n) {
        this.m = m; this.n = n;
        for (int s = 1; s <= 9; s++) walk(s, 1);
        return count;
    }
}
