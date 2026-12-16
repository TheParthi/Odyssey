import java.util.*;

class Solution {
    private final List<Integer> out = new ArrayList<>();

    private void show(int i, int n) {
        if (i > n) return;
        out.add(i);
        show(i + 1, n);
    }

    public int[] solve(int n) {
        show(1, n);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
