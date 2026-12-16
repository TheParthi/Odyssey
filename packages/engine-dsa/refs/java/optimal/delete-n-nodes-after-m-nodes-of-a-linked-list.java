import java.util.*;

class Solution {
    public int[] solve(int[] values, int m, int n) {
        List<Integer> out = new ArrayList<>();
        int i = 0, len = values.length;
        while (i < len) {
            for (int k = 0; k < m && i < len; k++) out.add(values[i++]);
            i += n;
        }
        int[] r = new int[out.size()];
        for (int k = 0; k < r.length; k++) r[k] = out.get(k);
        return r;
    }
}
