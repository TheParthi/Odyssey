import java.util.*;

class Solution {
    private int[] down(int k) {
        if (k == 0) return new int[0];
        int[] rest = down(k - 1);
        int[] fresh = new int[rest.length + 1];
        fresh[0] = k;
        System.arraycopy(rest, 0, fresh, 1, rest.length);
        return fresh;
    }

    public int[] solve(int n) {
        return down(n);
    }
}
