import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        int[] out = new int[n];
        for (int i = n - 1, k = 0; i >= 0; i--, k++) out[k] = values[i];
        return out;
    }
}
