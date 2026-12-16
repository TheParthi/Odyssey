import java.util.*;

class Solution {
    public int[] solve(int[] windows, int[] queries) {
        Set<Integer> seen = new HashSet<>();
        List<Integer> out = new ArrayList<>();
        for (int k = queries.length - 1; k >= 0; k--)
            if (seen.add(queries[k])) out.add(queries[k]);
        for (int w : windows)
            if (!seen.contains(w)) out.add(w);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
