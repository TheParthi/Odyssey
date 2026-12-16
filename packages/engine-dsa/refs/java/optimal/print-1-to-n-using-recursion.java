import java.util.*;

class Solution {
    private int[] out;
    public int[] solve(int n) {
        out = new int[n];
        show(n);
        return out;
    }
    private void show(int i) {
        if (i == 0) return;
        show(i - 1);
        out[i - 1] = i;
    }
}
