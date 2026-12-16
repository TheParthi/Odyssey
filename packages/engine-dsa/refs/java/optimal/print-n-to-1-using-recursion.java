import java.util.*;

class Solution {
    private List<Integer> out = new ArrayList<>();
    public int[] solve(int n) {
        down(n);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
    private void down(int k) {
        if (k == 0) return;
        out.add(k);
        down(k - 1);
    }
}
