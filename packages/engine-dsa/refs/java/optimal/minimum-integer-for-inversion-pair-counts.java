import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int[] sorted = Arrays.stream(nums).distinct().sorted().toArray();
        long lo = 1, hi = (long) sorted[sorted.length - 1] - sorted[0];
        long answer = -1;
        while (lo <= hi) {
            long mid = (lo + hi) / 2;
            if (countPairs(nums, sorted, mid) >= k) { answer = mid; hi = mid - 1; }
            else lo = mid + 1;
        }
        return (int) answer;
    }

    private static long countPairs(int[] nums, int[] sorted, long x) {
        long[] tree = new long[sorted.length + 1];
        long pairs = 0;
        for (int v : nums) {
            int r = Arrays.binarySearch(sorted, v) + 1;
            pairs += prefix(tree, atMost(sorted, v + x)) - prefix(tree, r);
            for (int t = r; t < tree.length; t += t & -t) tree[t]++;
        }
        return pairs;
    }

    private static int atMost(int[] a, long value) {
        int lo = 0, hi = a.length;
        while (lo < hi) { int c = (lo + hi) >>> 1; if (a[c] <= value) lo = c + 1; else hi = c; }
        return lo;
    }

    private static long prefix(long[] tree, int upto) {
        long s = 0;
        for (int i = upto; i > 0; i -= i & -i) s += tree[i];
        return s;
    }
}
