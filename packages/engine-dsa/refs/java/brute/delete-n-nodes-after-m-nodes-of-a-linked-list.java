import java.util.*;

class Solution {
    public int[] solve(int[] values, int m, int n) {
        List<Integer> kept = new ArrayList<>();
        int pos = 0;
        for (int v : values) {
            if (pos % (m + n) < m) kept.add(v);
            pos++;
        }
        int[] out = new int[kept.size()];
        for (int i = 0; i < out.length; i++) out[i] = kept.get(i);
        return out;
    }
}
