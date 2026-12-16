import java.util.*;

class Solution {
    public int[] solve(int[] values, int val) {
        List<Integer> small = new ArrayList<>();
        List<Integer> big = new ArrayList<>();
        for (int v : values) {
            if (v < val) small.add(v);
            else big.add(v);
        }
        int[] order = new int[small.size() + big.size()];
        int k = 0;
        for (int v : small) order[k++] = v;
        for (int v : big) order[k++] = v;
        return order;
    }
}
