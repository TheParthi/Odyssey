import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        int[] out = new int[n];
        int k = 0;
        for (int i = n - 1; i >= 1; i--) if (values[i] < 0) out[k++] = values[i];
        if (n > 0) out[k++] = values[0];
        for (int i = 1; i < n; i++) if (values[i] >= 0) out[k++] = values[i];
        return out;
    }
}
