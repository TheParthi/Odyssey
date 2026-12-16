import java.util.*;

class Solution {
    public long[] solve(long[] v1, int[] v2) {
        List<Long> all = new ArrayList<>();
        int longest = Math.max(v1.length, v2.length);
        for (int k = 0; k < longest; k++) {
            if (k < v1.length) all.add(v1[k]);
            if (k < v2.length) all.add((long) v2[k]);
        }
        long[] out = new long[all.size()];
        int at = 0;
        while (at < all.size()) {
            out[at] = all.get(at);
            at++;
        }
        return out;
    }
}
