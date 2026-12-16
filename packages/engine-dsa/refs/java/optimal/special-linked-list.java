import java.util.*;

class Solution {
    public int[] solve(int[] values, int val) {
        int[] out = new int[values.length];
        int k = 0;
        for (int v : values) if (v < val) out[k++] = v;
        for (int v : values) if (v >= val) out[k++] = v;
        return out;
    }
}
