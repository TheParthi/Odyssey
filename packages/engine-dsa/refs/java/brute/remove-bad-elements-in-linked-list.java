import java.util.*;

class Solution {
    public int[] solve(int[] values, int val) {
        List<Integer> kept = new ArrayList<>();
        for (int v : values) {
            if (v != val) kept.add(v);
        }
        int[] out = new int[kept.size()];
        for (int i = 0; i < out.length; i++) out[i] = kept.get(i);
        return out;
    }
}
