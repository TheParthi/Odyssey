import java.util.*;

class Solution {
    int[] a, tree;
    int n;

    public int[] solve(int[] arr) {
        a = arr.clone();
        n = a.length;
        long comparisons = (long) n * (n - 1) / 2;
        tree = new int[2 * n];
        Arrays.fill(tree, -1);
        for (int p = 0; p < n; p++) tree[n + p] = p;
        for (int p = n - 1; p >= 1; p--) tree[p] = pick(tree[2 * p], tree[2 * p + 1]);
        int swaps = 0;
        for (int i = 0; i < n - 1; i++) {
            int m = firstMin(i);
            if (m != i) {
                int t = a[i]; a[i] = a[m]; a[m] = t;
                swaps++;
                refresh(i);
                refresh(m);
            }
        }
        return new int[] { (int) comparisons, swaps };
    }

    int pick(int x, int y) {
        if (x == -1) return y;
        if (y == -1) return x;
        if (a[y] < a[x] || (a[y] == a[x] && y < x)) return y;
        return x;
    }

    int firstMin(int from) {
        int best = -1, l = from + n, r = 2 * n;
        while (l < r) {
            if ((l & 1) == 1) { best = pick(best, tree[l]); l++; }
            if ((r & 1) == 1) { r--; best = pick(best, tree[r]); }
            l >>= 1; r >>= 1;
        }
        return best;
    }

    void refresh(int pos) {
        for (int p = (pos + n) >> 1; p >= 1; p >>= 1) tree[p] = pick(tree[2 * p], tree[2 * p + 1]);
    }
}
