import java.util.*;

class Solution {
    public int solve(int[] a, int[] b, int k) {
        int[] all = new int[a.length + b.length];
        System.arraycopy(a, 0, all, 0, a.length);
        System.arraycopy(b, 0, all, a.length, b.length);
        Arrays.sort(all);
        return all[k - 1];
    }
}
