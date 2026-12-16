import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int[] vals = Arrays.stream(arr).distinct().sorted().toArray();
        int size = vals.length;
        long[] tree = new long[size + 1];
        long answer = 0;
        for (int x : arr) {
            int r = Arrays.binarySearch(vals, x) + 1;
            int k = r - 1;
            long top = 0;
            while (k > 0) {
                top = Math.max(top, tree[k]);
                k -= k & -k;
            }
            long here = top + x;
            answer = Math.max(answer, here);
            k = r;
            while (k <= size) {
                tree[k] = Math.max(tree[k], here);
                k += k & -k;
            }
        }
        return (int) answer;
    }
}
