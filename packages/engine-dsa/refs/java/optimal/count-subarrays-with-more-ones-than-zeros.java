import java.util.*;

class Solution {
    public int solve(int[] nums) {
        final int MOD = 1000000007;
        int n = nums.length;
        long[] tree = new long[2 * n + 2];
        int prefix = n + 1;
        long count = 0;
        for (int k = prefix; k < tree.length; k += k & -k) tree[k]++;
        for (int x : nums) {
            prefix += x == 1 ? 1 : -1;
            long less = 0;
            for (int k = prefix - 1; k > 0; k -= k & -k) less += tree[k];
            count = (count + less) % MOD;
            for (int k = prefix; k < tree.length; k += k & -k) tree[k]++;
        }
        return (int) count;
    }
}
